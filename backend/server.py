from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Set
import uuid
from datetime import datetime, timedelta
import hashlib
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import random
import aioredis
from apscheduler.schedulers.asyncio import AsyncIOScheduler
import feedparser
import requests
from bs4 import BeautifulSoup

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Redis connection for real-time features
redis = None

# Create the main app without a prefix
app = FastAPI(title="AI Micro-Learning App", description="AI-powered learning platform for competitive exams")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# AI Chat Setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# WebSocket Manager for real-time features
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.room_connections: Dict[str, Set[str]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        # Remove from all rooms
        for room_id in list(self.room_connections.keys()):
            if user_id in self.room_connections[room_id]:
                self.room_connections[room_id].remove(user_id)
                if not self.room_connections[room_id]:
                    del self.room_connections[room_id]

    async def join_room(self, user_id: str, room_id: str):
        if room_id not in self.room_connections:
            self.room_connections[room_id] = set()
        self.room_connections[room_id].add(user_id)

    async def leave_room(self, user_id: str, room_id: str):
        if room_id in self.room_connections and user_id in self.room_connections[room_id]:
            self.room_connections[room_id].remove(user_id)
            if not self.room_connections[room_id]:
                del self.room_connections[room_id]

    async def send_personal_message(self, message: str, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_text(message)
            except:
                self.disconnect(user_id)

    async def broadcast_to_room(self, message: str, room_id: str):
        if room_id in self.room_connections:
            for user_id in list(self.room_connections[room_id]):
                await self.send_personal_message(message, user_id)

manager = ConnectionManager()

# Scheduler for daily quizzes
scheduler = AsyncIOScheduler()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    exam_preferences: List[str] = Field(default_factory=list)
    weak_topics: List[str] = Field(default_factory=list)
    points: int = 0
    streak: int = 0
    level: int = 1
    badges: List[str] = Field(default_factory=list)
    last_activity: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    email: str
    name: str
    exam_preferences: Optional[List[str]] = None

class Question(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question_text: str
    options: List[str]
    correct_answer: int
    explanation: str
    topic: str
    exam_type: str
    difficulty: str
    source: str = "AI"  # "AI", "Past_Paper", "News"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuizRequest(BaseModel):
    user_id: str
    exam_type: str
    topic: Optional[str] = None
    difficulty: str = "medium"
    num_questions: int = 5

class LiveQuizSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    exam_type: str
    questions: List[Question]
    participants: List[str] = Field(default_factory=list)
    max_participants: int = 50
    start_time: datetime
    duration_minutes: int = 15
    status: str = "waiting"  # waiting, active, completed
    leaderboard: List[Dict] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class GroupQuizRequest(BaseModel):
    creator_id: str
    title: str
    exam_type: str
    topic: Optional[str] = None
    difficulty: str = "medium"
    num_questions: int = 5
    max_participants: int = 10

class QuizSubmission(BaseModel):
    quiz_id: str
    user_id: str
    answers: List[int]
    submission_time: Optional[datetime] = None

class QuizResult(BaseModel):
    quiz_id: str
    user_id: str
    score: int
    total_questions: int
    percentage: float
    correct_answers: List[bool]
    explanations: List[str]
    points_earned: int
    time_taken: Optional[int] = None  # seconds
    rank: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class MistakeEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    question_id: str
    topic: str
    exam_type: str
    mistake_count: int = 1
    last_attempted: datetime = Field(default_factory=datetime.utcnow)

class ConceptShort(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    exam_type: str
    topic: str
    source: str = "AI"  # "AI", "News"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class NewsItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    summary: str
    source: str
    url: str
    category: str = "General"
    state: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Initialize Redis and Scheduler
async def init_redis():
    global redis
    try:
        redis = aioredis.from_url("redis://localhost:6379", decode_responses=True)
        await redis.ping()
        logging.info("Redis connected successfully")
    except Exception as e:
        logging.warning(f"Redis connection failed: {e}. Using in-memory storage.")
        redis = None

async def init_scheduler():
    scheduler.start()
    # Schedule daily grand quiz at 7 PM IST
    scheduler.add_job(
        create_daily_grand_quiz,
        'cron',
        hour=19,
        minute=0,
        id='daily_grand_quiz'
    )
    logging.info("Scheduler initialized")

# News fetching functions
async def fetch_indian_news():
    """Fetch latest Indian news from RSS feeds"""
    news_sources = [
        ("https://feeds.feedburner.com/ndtvnews-top-stories", "NDTV", "National"),
        ("https://timesofindia.indiatimes.com/rssfeedstopstories.cms", "TOI", "National"),
    ]
    
    news_items = []
    for url, source, category in news_sources:
        try:
            feed = feedparser.parse(url)
            for entry in feed.entries[:5]:  # Get top 5 from each source
                news_item = NewsItem(
                    title=entry.title,
                    summary=entry.summary if hasattr(entry, 'summary') else entry.title,
                    source=source,
                    url=entry.link,
                    category=category
                )
                news_items.append(news_item)
        except Exception as e:
            logging.error(f"Failed to fetch news from {source}: {e}")
    
    return news_items

async def generate_news_based_mcqs(news_items: List[NewsItem], num_questions: int = 5) -> List[Question]:
    """Generate MCQs based on current news"""
    try:
        # Prepare news content for AI
        news_content = "\n".join([f"- {item.title}: {item.summary}" for item in news_items[:10]])
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"news_mcq_{uuid.uuid4()}",
            system_message=f"""Generate {num_questions} multiple choice questions based on the following current news items. 
            Make them suitable for competitive exam preparation (UPSC/SSC level).
            
            Focus on:
            - Current affairs and general knowledge
            - Government policies and schemes
            - Economic developments
            - International relations
            - Science and technology updates
            
            Format as JSON array:
            [
              {{
                "question_text": "Question here?",
                "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
                "correct_answer": 0,
                "explanation": "Detailed explanation with reference to the news",
                "topic": "Current Affairs"
              }}
            ]"""
        ).with_model("openai", "gpt-4o-mini")

        user_message = UserMessage(
            text=f"Generate {num_questions} current affairs MCQs based on these news items:\n\n{news_content}"
        )

        response = await chat.send_message(user_message)
        questions_data = json.loads(response.strip())
        
        questions = []
        for q_data in questions_data:
            question = Question(
                question_text=q_data["question_text"],
                options=q_data["options"],
                correct_answer=q_data["correct_answer"],
                explanation=q_data["explanation"],
                topic=q_data.get("topic", "Current Affairs"),
                exam_type="Current Affairs",
                difficulty="medium",
                source="News"
            )
            questions.append(question)
            
        return questions
        
    except Exception as e:
        logging.error(f"News MCQ generation failed: {e}")
        return []

# Daily Quiz Functions
async def create_daily_grand_quiz():
    """Create daily grand quiz"""
    try:
        # Fetch news and generate questions
        news_items = await fetch_indian_news()
        news_questions = await generate_news_based_mcqs(news_items, 3)
        
        # Generate additional AI questions
        ai_questions = await generate_ai_questions("UPSC", "Current Affairs", "medium", 7)
        
        all_questions = news_questions + ai_questions[:7]  # Total 10 questions
        
        # Create live quiz session
        daily_quiz = LiveQuizSession(
            title=f"Daily Grand Quiz - {datetime.now().strftime('%B %d, %Y')}",
            exam_type="Mixed",
            questions=all_questions,
            start_time=datetime.utcnow(),
            duration_minutes=15,
            max_participants=100
        )
        
        # Store in database
        await db.live_quizzes.insert_one(daily_quiz.dict())
        
        # Store news items
        for news_item in news_items:
            await db.news_items.insert_one(news_item.dict())
        
        logging.info(f"Daily grand quiz created: {daily_quiz.id}")
        
    except Exception as e:
        logging.error(f"Failed to create daily grand quiz: {e}")

# AI Question Generation Function (Enhanced)
async def generate_ai_questions(exam_type: str, topic: str = None, difficulty: str = "medium", num_questions: int = 5) -> List[Question]:
    """Generate AI questions using Emergent LLM"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"question_gen_{uuid.uuid4()}",
            system_message=f"""You are an expert question generator for competitive exams. Generate {num_questions} multiple choice questions for {exam_type} exam.
            
Requirements:
- Topic: {topic if topic else 'General'}
- Difficulty: {difficulty}
- Each question should have 4 options
- Provide detailed explanations
- Make questions relevant to latest exam patterns
- Include current affairs if applicable
- Format your response as valid JSON array

Format:
[
  {{
    "question_text": "Question here?",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correct_answer": 0,
    "explanation": "Detailed explanation here",
    "topic": "{topic if topic else 'General'}",
    "difficulty": "{difficulty}"
  }}
]"""
        ).with_model("openai", "gpt-4o-mini")

        user_message = UserMessage(
            text=f"Generate {num_questions} {difficulty} level questions for {exam_type} exam on topic: {topic if topic else 'General Knowledge'}. Return only valid JSON array format."
        )

        response = await chat.send_message(user_message)
        
        # Parse AI response
        questions_data = json.loads(response.strip())
        
        questions = []
        for q_data in questions_data:
            question = Question(
                question_text=q_data["question_text"],
                options=q_data["options"],
                correct_answer=q_data["correct_answer"],
                explanation=q_data["explanation"],
                topic=q_data["topic"],
                exam_type=exam_type,
                difficulty=difficulty,
                source="AI"
            )
            questions.append(question)
            
        return questions
        
    except Exception as e:
        logging.error(f"AI question generation failed: {e}")
        # Fallback to sample questions
        return await get_fallback_questions(exam_type, topic, difficulty, num_questions)

async def get_fallback_questions(exam_type: str, topic: str, difficulty: str, num_questions: int) -> List[Question]:
    """Fallback questions when AI generation fails"""
    sample_questions = [
        {
            "question_text": "What is the capital of India?",
            "options": ["Mumbai", "New Delhi", "Kolkata", "Chennai"],
            "correct_answer": 1,
            "explanation": "New Delhi is the capital of India.",
            "topic": "Geography"
        },
        {
            "question_text": "Who wrote the book 'Discovery of India'?",
            "options": ["Mahatma Gandhi", "Jawaharlal Nehru", "Subhas Chandra Bose", "Sardar Patel"],
            "correct_answer": 1,
            "explanation": "Jawaharlal Nehru wrote 'The Discovery of India' during his imprisonment.",
            "topic": "History"
        },
        {
            "question_text": "What is the chemical symbol for Gold?",
            "options": ["Go", "Gd", "Au", "Ag"],
            "correct_answer": 2,
            "explanation": "Au is the chemical symbol for Gold, derived from the Latin word 'aurum'.",
            "topic": "Science"
        }
    ]
    
    questions = []
    for i in range(min(num_questions, len(sample_questions))):
        q_data = sample_questions[i % len(sample_questions)]
        question = Question(
            question_text=q_data["question_text"],
            options=q_data["options"],
            correct_answer=q_data["correct_answer"],
            explanation=q_data["explanation"],
            topic=topic or q_data["topic"],
            exam_type=exam_type,
            difficulty=difficulty,
            source="Fallback"
        )
        questions.append(question)
    
    return questions

# WebSocket endpoint
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            if message_data["type"] == "join_room":
                await manager.join_room(user_id, message_data["room_id"])
                await manager.broadcast_to_room(
                    json.dumps({
                        "type": "user_joined",
                        "user_id": user_id,
                        "room_id": message_data["room_id"]
                    }),
                    message_data["room_id"]
                )
            
            elif message_data["type"] == "quiz_answer":
                # Handle real-time quiz answers
                await manager.broadcast_to_room(
                    json.dumps({
                        "type": "answer_submitted",
                        "user_id": user_id,
                        "question_index": message_data.get("question_index"),
                        "timestamp": datetime.utcnow().isoformat()
                    }),
                    message_data["room_id"]
                )
                
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# API Routes (Enhanced)
@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    """Create a new user"""
    user = User(
        email=user_data.email,
        name=user_data.name,
        exam_preferences=user_data.exam_preferences or []
    )
    await db.users.insert_one(user.dict())
    return user

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get user by ID"""
    user_data = await db.users.find_one({"id": user_id})
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user_data)

@api_router.post("/quiz/generate")
async def generate_quiz(request: QuizRequest, background_tasks: BackgroundTasks):
    """Generate AI-powered quiz"""
    quiz_id = str(uuid.uuid4())
    
    # Generate questions using AI
    questions = await generate_ai_questions(
        exam_type=request.exam_type,
        topic=request.topic,
        difficulty=request.difficulty,
        num_questions=request.num_questions
    )
    
    # Store quiz in database
    quiz_data = {
        "id": quiz_id,
        "user_id": request.user_id,
        "exam_type": request.exam_type,
        "topic": request.topic,
        "difficulty": request.difficulty,
        "questions": [q.dict() for q in questions],
        "created_at": datetime.utcnow()
    }
    
    await db.quizzes.insert_one(quiz_data)
    
    return {
        "quiz_id": quiz_id,
        "questions": questions,
        "created_at": datetime.utcnow()
    }

@api_router.post("/quiz/group/create")
async def create_group_quiz(request: GroupQuizRequest):
    """Create a group quiz session"""
    questions = await generate_ai_questions(
        exam_type=request.exam_type,
        topic=request.topic,
        difficulty=request.difficulty,
        num_questions=request.num_questions
    )
    
    group_quiz = LiveQuizSession(
        title=request.title,
        exam_type=request.exam_type,
        questions=questions,
        participants=[request.creator_id],
        max_participants=request.max_participants,
        start_time=datetime.utcnow() + timedelta(minutes=2),  # Start in 2 minutes
        duration_minutes=request.num_questions * 1.5,  # 1.5 min per question
        status="waiting"
    )
    
    await db.live_quizzes.insert_one(group_quiz.dict())
    
    return {
        "quiz_id": group_quiz.id,
        "room_id": group_quiz.id,
        "start_time": group_quiz.start_time,
        "duration_minutes": group_quiz.duration_minutes
    }

@api_router.post("/quiz/group/{quiz_id}/join")
async def join_group_quiz(quiz_id: str, user_id: str):
    """Join a group quiz"""
    quiz_data = await db.live_quizzes.find_one({"id": quiz_id})
    if not quiz_data:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    quiz = LiveQuizSession(**quiz_data)
    
    if len(quiz.participants) >= quiz.max_participants:
        raise HTTPException(status_code=400, detail="Quiz is full")
    
    if user_id not in quiz.participants:
        await db.live_quizzes.update_one(
            {"id": quiz_id},
            {"$push": {"participants": user_id}}
        )
    
    return {"message": "Joined successfully", "participants_count": len(quiz.participants) + 1}

@api_router.get("/quiz/daily")
async def get_daily_quiz():
    """Get today's daily grand quiz"""
    today = datetime.utcnow().date()
    daily_quiz = await db.live_quizzes.find_one({
        "title": {"$regex": f"Daily Grand Quiz.*{today.strftime('%B %d, %Y')}"},
        "created_at": {
            "$gte": datetime.combine(today, datetime.min.time()),
            "$lt": datetime.combine(today + timedelta(days=1), datetime.min.time())
        }
    })
    
    if not daily_quiz:
        # Create one if doesn't exist
        await create_daily_grand_quiz()
        daily_quiz = await db.live_quizzes.find_one({
            "title": {"$regex": f"Daily Grand Quiz.*{today.strftime('%B %d, %Y')}"}
        })
    
    return LiveQuizSession(**daily_quiz) if daily_quiz else None

@api_router.get("/quiz/live")
async def get_active_live_quizzes():
    """Get all active live quizzes"""
    current_time = datetime.utcnow()
    active_quizzes = await db.live_quizzes.find({
        "status": {"$in": ["waiting", "active"]},
        "start_time": {"$gte": current_time - timedelta(hours=1)}
    }).to_list(20)
    
    return [LiveQuizSession(**quiz) for quiz in active_quizzes]

@api_router.post("/quiz/submit")
async def submit_quiz(submission: QuizSubmission, background_tasks: BackgroundTasks):
    """Submit quiz and get results"""
    # Get quiz data
    quiz_data = await db.quizzes.find_one({"id": submission.quiz_id})
    if not quiz_data:
        # Check if it's a live quiz
        quiz_data = await db.live_quizzes.find_one({"id": submission.quiz_id})
        if not quiz_data:
            raise HTTPException(status_code=404, detail="Quiz not found")
    
    questions = [Question(**q) for q in quiz_data["questions"]]
    
    # Calculate results
    correct_answers = []
    explanations = []
    score = 0
    
    for i, user_answer in enumerate(submission.answers):
        is_correct = user_answer == questions[i].correct_answer
        correct_answers.append(is_correct)
        explanations.append(questions[i].explanation)
        if is_correct:
            score += 1
    
    percentage = (score / len(questions)) * 100
    points_earned = score * 10  # 10 points per correct answer
    
    # Calculate rank for live quizzes
    rank = None
    if "title" in quiz_data:  # Live quiz
        # Get all submissions for this live quiz
        all_results = await db.quiz_results.find({"quiz_id": submission.quiz_id}).to_list(1000)
        all_results.sort(key=lambda x: (-x["score"], x.get("time_taken", 999)))
        rank = len([r for r in all_results if r["score"] > score]) + 1
    
    # Update user points and track mistakes
    background_tasks.add_task(update_user_progress, submission.user_id, points_earned, submission, questions, correct_answers)
    
    result = QuizResult(
        quiz_id=submission.quiz_id,
        user_id=submission.user_id,
        score=score,
        total_questions=len(questions),
        percentage=percentage,
        correct_answers=correct_answers,
        explanations=explanations,
        points_earned=points_earned,
        rank=rank,
        submission_time=submission.submission_time or datetime.utcnow()
    )
    
    # Store result
    await db.quiz_results.insert_one(result.dict())
    
    return result

async def update_user_progress(user_id: str, points_earned: int, submission: QuizSubmission, questions: List[Question], correct_answers: List[bool]):
    """Update user progress and track mistakes"""
    # Update user points and level
    user_data = await db.users.find_one({"id": user_id})
    if user_data:
        new_points = user_data["points"] + points_earned
        new_level = new_points // 100 + 1  # Level up every 100 points
        
        # Calculate streak
        today = datetime.utcnow().date()
        last_activity = user_data.get("last_activity", datetime.utcnow()).date()
        
        if last_activity == today - timedelta(days=1):
            new_streak = user_data.get("streak", 0) + 1
        elif last_activity == today:
            new_streak = user_data.get("streak", 0)
        else:
            new_streak = 1
        
        await db.users.update_one(
            {"id": user_id},
            {
                "$set": {
                    "points": new_points,
                    "level": new_level,
                    "streak": new_streak,
                    "last_activity": datetime.utcnow()
                }
            }
        )
    
    # Track mistakes
    for i, (is_correct, question) in enumerate(zip(correct_answers, questions)):
        if not is_correct:
            # Check if mistake already exists
            existing_mistake = await db.mistakes.find_one({
                "user_id": user_id,
                "question_id": question.id
            })
            
            if existing_mistake:
                await db.mistakes.update_one(
                    {"user_id": user_id, "question_id": question.id},
                    {
                        "$inc": {"mistake_count": 1},
                        "$set": {"last_attempted": datetime.utcnow()}
                    }
                )
            else:
                mistake = MistakeEntry(
                    user_id=user_id,
                    question_id=question.id,
                    topic=question.topic,
                    exam_type=question.exam_type
                )
                await db.mistakes.insert_one(mistake.dict())

@api_router.get("/users/{user_id}/mistakes")
async def get_user_mistakes(user_id: str):
    """Get user's mistake book"""
    mistakes = await db.mistakes.find({"user_id": user_id}).to_list(100)
    return [MistakeEntry(**mistake) for mistake in mistakes]

@api_router.post("/quiz/adaptive/{user_id}")
async def generate_adaptive_quiz(user_id: str, exam_type: str = "UPSC", num_questions: int = 5):
    """Generate adaptive quiz based on user's weak areas"""
    # Get user's mistakes by topic
    mistakes_pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": "$topic", "count": {"$sum": "$mistake_count"}}},
        {"$sort": {"count": -1}},
        {"$limit": 3}
    ]
    weak_topics = await db.mistakes.aggregate(mistakes_pipeline).to_list(3)
    
    if not weak_topics:
        # Generate general quiz if no mistakes found
        return await generate_quiz(QuizRequest(
            user_id=user_id,
            exam_type=exam_type,
            num_questions=num_questions
        ), BackgroundTasks())
    
    # Generate questions focusing on weak topics
    adaptive_questions = []
    questions_per_topic = max(1, num_questions // len(weak_topics))
    
    for topic_data in weak_topics:
        topic = topic_data["_id"]
        topic_questions = await generate_ai_questions(
            exam_type=exam_type,
            topic=topic,
            difficulty="medium",
            num_questions=questions_per_topic
        )
        adaptive_questions.extend(topic_questions)
    
    # Fill remaining slots with general questions
    remaining = num_questions - len(adaptive_questions)
    if remaining > 0:
        general_questions = await generate_ai_questions(
            exam_type=exam_type,
            difficulty="medium",
            num_questions=remaining
        )
        adaptive_questions.extend(general_questions)
    
    quiz_id = str(uuid.uuid4())
    
    # Store adaptive quiz
    quiz_data = {
        "id": quiz_id,
        "user_id": user_id,
        "exam_type": exam_type,
        "quiz_type": "adaptive",
        "weak_topics": [t["_id"] for t in weak_topics],
        "questions": [q.dict() for q in adaptive_questions[:num_questions]],
        "created_at": datetime.utcnow()
    }
    
    await db.quizzes.insert_one(quiz_data)
    
    return {
        "quiz_id": quiz_id,
        "questions": adaptive_questions[:num_questions],
        "weak_topics": [t["_id"] for t in weak_topics],
        "created_at": datetime.utcnow()
    }

@api_router.get("/users/{user_id}/dashboard")
async def get_user_dashboard(user_id: str):
    """Get user dashboard data"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get recent quiz results
    recent_results = await db.quiz_results.find(
        {"user_id": user_id}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    # Get mistakes by topic
    mistakes_pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": "$topic", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    mistakes_by_topic = await db.mistakes.aggregate(mistakes_pipeline).to_list(10)
    
    # Calculate performance stats
    total_quizzes = len(recent_results)
    avg_score = sum(r["percentage"] for r in recent_results) / total_quizzes if total_quizzes > 0 else 0
    
    return {
        "user": User(**user),
        "recent_results": [QuizResult(**result) for result in recent_results],
        "mistakes_by_topic": mistakes_by_topic,
        "total_quizzes": total_quizzes,
        "average_score": avg_score,
        "performance_trend": "improving" if total_quizzes >= 2 and recent_results[0]["percentage"] > recent_results[1]["percentage"] else "stable"
    }

@api_router.post("/concept-shorts/generate")
async def generate_daily_concepts(exam_type: str, background_tasks: BackgroundTasks):
    """Generate daily concept shorts using AI"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"concept_gen_{uuid.uuid4()}",
            system_message=f"""Generate 3 daily concept shorts for {exam_type} exam preparation. Each should be 1-2 sentences covering important formulas, facts, or tips.

Format as JSON array:
[
  {{
    "title": "Concept Title",
    "content": "Brief 1-2 sentence explanation",
    "topic": "Topic Name"
  }}
]"""
        ).with_model("openai", "gpt-4o-mini")

        user_message = UserMessage(
            text=f"Generate 3 concept shorts for {exam_type} exam. Include important formulas, GK facts, or exam tips."
        )

        response = await chat.send_message(user_message)
        concepts_data = json.loads(response.strip())
        
        concepts = []
        for concept_data in concepts_data:
            concept = ConceptShort(
                title=concept_data["title"],
                content=concept_data["content"],
                exam_type=exam_type,
                topic=concept_data["topic"],
                source="AI"
            )
            concepts.append(concept)
            
        # Store in database
        for concept in concepts:
            await db.concept_shorts.insert_one(concept.dict())
        
        return {"concepts": concepts}
        
    except Exception as e:
        logging.error(f"Concept generation failed: {e}")
        return {"concepts": []}

@api_router.get("/concept-shorts/{exam_type}")
async def get_daily_concepts(exam_type: str):
    """Get today's concept shorts"""
    today = datetime.utcnow().date()
    concepts = await db.concept_shorts.find({
        "exam_type": exam_type,
        "created_at": {
            "$gte": datetime.combine(today, datetime.min.time()),
            "$lt": datetime.combine(today + timedelta(days=1), datetime.min.time())
        }
    }).to_list(10)
    
    return [ConceptShort(**concept) for concept in concepts]

@api_router.get("/news/current-affairs")
async def get_current_affairs():
    """Get current affairs news"""
    today = datetime.utcnow().date()
    news_items = await db.news_items.find({
        "created_at": {
            "$gte": datetime.combine(today, datetime.min.time()),
            "$lt": datetime.combine(today + timedelta(days=1), datetime.min.time())
        }
    }).to_list(20)
    
    return [NewsItem(**item) for item in news_items]

@api_router.post("/news/generate-mcqs")
async def generate_current_affairs_mcqs(num_questions: int = 5):
    """Generate MCQs from current news"""
    # Get today's news
    today = datetime.utcnow().date()
    news_items = await db.news_items.find({
        "created_at": {
            "$gte": datetime.combine(today, datetime.min.time()),
            "$lt": datetime.combine(today + timedelta(days=1), datetime.min.time())
        }
    }).to_list(10)
    
    if not news_items:
        # Fetch fresh news if none in database
        news_items = await fetch_indian_news()
        for item in news_items:
            await db.news_items.insert_one(item.dict())
    
    news_objects = [NewsItem(**item) for item in news_items]
    questions = await generate_news_based_mcqs(news_objects, num_questions)
    
    # Store questions
    for question in questions:
        await db.questions.insert_one(question.dict())
    
    return {"questions": questions, "news_sources": len(news_objects)}

@api_router.get("/exam-types")
async def get_exam_types():
    """Get available exam types"""
    return {
        "exam_types": [
            "UPSC", "SSC", "IIT-JEE", "NEET", "AIIMS", 
            "CAT", "Banking", "State PSC", "Railway", "Police", "Current Affairs"
        ]
    }

@api_router.get("/topics/{exam_type}")
async def get_topics_by_exam(exam_type: str):
    """Get topics for specific exam"""
    topics_map = {
        "UPSC": ["History", "Geography", "Polity", "Economics", "Environment", "Current Affairs", "International Relations"],
        "SSC": ["General Knowledge", "Quantitative Aptitude", "English", "Reasoning"],
        "IIT-JEE": ["Physics", "Chemistry", "Mathematics"],
        "NEET": ["Physics", "Chemistry", "Biology"],
        "Banking": ["Quantitative Aptitude", "Reasoning", "English", "General Awareness", "Current Affairs"],
        "CAT": ["Quantitative Ability", "Verbal Ability", "Data Interpretation", "Logical Reasoning"],
        "Current Affairs": ["National News", "International News", "Economy", "Politics", "Sports", "Awards"]
    }
    
    return {"topics": topics_map.get(exam_type, ["General Knowledge"])}

@api_router.get("/leaderboard/daily")
async def get_daily_leaderboard():
    """Get daily quiz leaderboard"""
    today = datetime.utcnow().date()
    
    # Get today's quiz results
    pipeline = [
        {
            "$match": {
                "created_at": {
                    "$gte": datetime.combine(today, datetime.min.time()),
                    "$lt": datetime.combine(today + timedelta(days=1), datetime.min.time())
                }
            }
        },
        {
            "$lookup": {
                "from": "users",
                "localField": "user_id",
                "foreignField": "id",
                "as": "user"
            }
        },
        {
            "$unwind": "$user"
        },
        {
            "$group": {
                "_id": "$user_id",
                "name": {"$first": "$user.name"},
                "total_score": {"$sum": "$score"},
                "total_questions": {"$sum": "$total_questions"},
                "quiz_count": {"$sum": 1},
                "points": {"$sum": "$points_earned"}
            }
        },
        {
            "$addFields": {
                "avg_percentage": {
                    "$multiply": [
                        {"$divide": ["$total_score", "$total_questions"]},
                        100
                    ]
                }
            }
        },
        {
            "$sort": {"points": -1, "avg_percentage": -1}
        },
        {
            "$limit": 50
        }
    ]
    
    leaderboard = await db.quiz_results.aggregate(pipeline).to_list(50)
    
    return {
        "date": today.isoformat(),
        "leaderboard": leaderboard,
        "total_participants": len(leaderboard)
    }

# Health check
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await init_redis()
    await init_scheduler()
    # Create initial daily quiz
    await create_daily_grand_quiz()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    scheduler.shutdown()