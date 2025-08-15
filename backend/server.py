from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import hashlib
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="AI Micro-Learning App", description="AI-powered learning platform for competitive exams")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# AI Chat Setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    exam_preferences: List[str] = Field(default_factory=list)
    weak_topics: List[str] = Field(default_factory=list)
    points: int = 0
    streak: int = 0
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
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuizRequest(BaseModel):
    user_id: str
    exam_type: str
    topic: Optional[str] = None
    difficulty: str = "medium"
    num_questions: int = 5

class QuizResponse(BaseModel):
    quiz_id: str
    questions: List[Question]
    created_at: datetime

class QuizSubmission(BaseModel):
    quiz_id: str
    user_id: str
    answers: List[int]

class QuizResult(BaseModel):
    quiz_id: str
    user_id: str
    score: int
    total_questions: int
    percentage: float
    correct_answers: List[bool]
    explanations: List[str]
    points_earned: int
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
    created_at: datetime = Field(default_factory=datetime.utcnow)

# AI Question Generation Function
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
                difficulty=difficulty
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
            difficulty=difficulty
        )
        questions.append(question)
    
    return questions

# API Routes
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

@api_router.post("/quiz/generate", response_model=QuizResponse)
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
    
    return QuizResponse(
        quiz_id=quiz_id,
        questions=questions,
        created_at=datetime.utcnow()
    )

@api_router.post("/quiz/submit", response_model=QuizResult)
async def submit_quiz(submission: QuizSubmission, background_tasks: BackgroundTasks):
    """Submit quiz and get results"""
    # Get quiz data
    quiz_data = await db.quizzes.find_one({"id": submission.quiz_id})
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
        points_earned=points_earned
    )
    
    # Store result
    await db.quiz_results.insert_one(result.dict())
    
    return result

async def update_user_progress(user_id: str, points_earned: int, submission: QuizSubmission, questions: List[Question], correct_answers: List[bool]):
    """Update user progress and track mistakes"""
    # Update user points
    await db.users.update_one(
        {"id": user_id},
        {
            "$inc": {"points": points_earned},
            "$set": {"last_activity": datetime.utcnow()}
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
    
    return {
        "user": User(**user),
        "recent_results": [QuizResult(**result) for result in recent_results],
        "mistakes_by_topic": mistakes_by_topic,
        "total_quizzes": len(recent_results)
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
                topic=concept_data["topic"]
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

@api_router.get("/exam-types")
async def get_exam_types():
    """Get available exam types"""
    return {
        "exam_types": [
            "UPSC", "SSC", "IIT-JEE", "NEET", "AIIMS", 
            "CAT", "Banking", "State PSC", "Railway", "Police"
        ]
    }

@api_router.get("/topics/{exam_type}")
async def get_topics_by_exam(exam_type: str):
    """Get topics for specific exam"""
    topics_map = {
        "UPSC": ["History", "Geography", "Polity", "Economics", "Environment", "Current Affairs"],
        "SSC": ["General Knowledge", "Quantitative Aptitude", "English", "Reasoning"],
        "IIT-JEE": ["Physics", "Chemistry", "Mathematics"],
        "NEET": ["Physics", "Chemistry", "Biology"],
        "Banking": ["Quantitative Aptitude", "Reasoning", "English", "General Awareness"],
        "CAT": ["Quantitative Ability", "Verbal Ability", "Data Interpretation", "Logical Reasoning"]
    }
    
    return {"topics": topics_map.get(exam_type, ["General Knowledge"])}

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

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()