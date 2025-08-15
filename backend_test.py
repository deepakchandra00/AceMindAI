import requests
import sys
import json
from datetime import datetime
import uuid

class AILearningAPITester:
    def __init__(self, base_url="https://learnboost-ai-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.quiz_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        return self.run_test("Health Check", "GET", "health", 200)

    def test_get_exam_types(self):
        """Test getting exam types"""
        success, response = self.run_test("Get Exam Types", "GET", "exam-types", 200)
        if success and 'exam_types' in response:
            print(f"   Found {len(response['exam_types'])} exam types")
            return True, response['exam_types']
        return False, []

    def test_get_topics(self, exam_type="UPSC"):
        """Test getting topics for an exam type"""
        success, response = self.run_test(f"Get Topics for {exam_type}", "GET", f"topics/{exam_type}", 200)
        if success and 'topics' in response:
            print(f"   Found {len(response['topics'])} topics for {exam_type}")
            return True, response['topics']
        return False, []

    def test_create_user(self):
        """Test creating a user"""
        user_data = {
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "name": "Test User",
            "exam_preferences": ["UPSC", "SSC"]
        }
        success, response = self.run_test("Create User", "POST", "users", 200, data=user_data)
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   Created user with ID: {self.user_id}")
            return True, response
        return False, {}

    def test_get_user(self):
        """Test getting user by ID"""
        if not self.user_id:
            print("❌ No user ID available for testing")
            return False, {}
        
        success, response = self.run_test("Get User", "GET", f"users/{self.user_id}", 200)
        return success, response

    def test_generate_quiz(self):
        """Test generating AI quiz"""
        if not self.user_id:
            print("❌ No user ID available for quiz generation")
            return False, {}

        quiz_data = {
            "user_id": self.user_id,
            "exam_type": "UPSC",
            "topic": "History",
            "difficulty": "medium",
            "num_questions": 3
        }
        
        success, response = self.run_test("Generate AI Quiz", "POST", "quiz/generate", 200, data=quiz_data)
        if success and 'quiz_id' in response:
            self.quiz_id = response['quiz_id']
            print(f"   Generated quiz with ID: {self.quiz_id}")
            print(f"   Number of questions: {len(response.get('questions', []))}")
            
            # Validate question structure
            questions = response.get('questions', [])
            if questions:
                first_question = questions[0]
                required_fields = ['question_text', 'options', 'correct_answer', 'explanation']
                missing_fields = [field for field in required_fields if field not in first_question]
                if missing_fields:
                    print(f"   ⚠️  Missing fields in question: {missing_fields}")
                else:
                    print(f"   ✅ Question structure is valid")
                    print(f"   Sample question: {first_question['question_text'][:50]}...")
            
            return True, response
        return False, {}

    def test_submit_quiz(self):
        """Test submitting quiz"""
        if not self.quiz_id or not self.user_id:
            print("❌ No quiz ID or user ID available for submission")
            return False, {}

        # Submit with dummy answers (all option 0)
        submission_data = {
            "quiz_id": self.quiz_id,
            "user_id": self.user_id,
            "answers": [0, 1, 2]  # 3 answers for 3 questions
        }
        
        success, response = self.run_test("Submit Quiz", "POST", "quiz/submit", 200, data=submission_data)
        if success:
            print(f"   Score: {response.get('score', 0)}/{response.get('total_questions', 0)}")
            print(f"   Percentage: {response.get('percentage', 0):.1f}%")
            print(f"   Points earned: {response.get('points_earned', 0)}")
            return True, response
        return False, {}

    def test_get_dashboard(self):
        """Test getting user dashboard"""
        if not self.user_id:
            print("❌ No user ID available for dashboard")
            return False, {}
        
        success, response = self.run_test("Get Dashboard", "GET", f"users/{self.user_id}/dashboard", 200)
        if success:
            user_data = response.get('user', {})
            print(f"   User points: {user_data.get('points', 0)}")
            print(f"   Total quizzes: {response.get('total_quizzes', 0)}")
            print(f"   Recent results: {len(response.get('recent_results', []))}")
            return True, response
        return False, {}

    def test_generate_concepts(self):
        """Test generating concept shorts"""
        success, response = self.run_test("Generate Concepts", "POST", "concept-shorts/generate?exam_type=UPSC", 200)
        if success:
            concepts = response.get('concepts', [])
            print(f"   Generated {len(concepts)} concepts")
            if concepts:
                print(f"   Sample concept: {concepts[0].get('title', 'N/A')}")
            return True, response
        return False, {}

    def test_get_concepts(self):
        """Test getting concept shorts"""
        success, response = self.run_test("Get Concepts", "GET", "concept-shorts/UPSC", 200)
        if success:
            print(f"   Retrieved {len(response)} concepts")
            return True, response
        return False, {}

    def test_adaptive_quiz(self):
        """Test adaptive quiz generation based on weak areas"""
        if not self.user_id:
            print("❌ No user ID available for adaptive quiz")
            return False, {}
        
        success, response = self.run_test("Generate Adaptive Quiz", "POST", f"quiz/adaptive/{self.user_id}?exam_type=UPSC&num_questions=3", 200)
        if success and 'quiz_id' in response:
            print(f"   Generated adaptive quiz with ID: {response['quiz_id']}")
            print(f"   Weak topics targeted: {response.get('weak_topics', [])}")
            print(f"   Number of questions: {len(response.get('questions', []))}")
            return True, response
        return False, {}

    def test_daily_quiz(self):
        """Test daily grand quiz"""
        success, response = self.run_test("Get Daily Quiz", "GET", "quiz/daily", 200)
        if success and response:
            print(f"   Daily quiz title: {response.get('title', 'N/A')}")
            print(f"   Questions: {len(response.get('questions', []))}")
            print(f"   Duration: {response.get('duration_minutes', 0)} minutes")
            print(f"   Participants: {len(response.get('participants', []))}")
            return True, response
        return False, {}

    def test_live_quizzes(self):
        """Test getting active live quizzes"""
        success, response = self.run_test("Get Live Quizzes", "GET", "quiz/live", 200)
        if success:
            print(f"   Found {len(response)} active live quizzes")
            if response:
                print(f"   Sample quiz: {response[0].get('title', 'N/A')}")
            return True, response
        return False, {}

    def test_create_group_quiz(self):
        """Test creating group quiz"""
        if not self.user_id:
            print("❌ No user ID available for group quiz creation")
            return False, {}

        group_quiz_data = {
            "creator_id": self.user_id,
            "title": "Test Group Challenge",
            "exam_type": "UPSC",
            "topic": "History",
            "difficulty": "medium",
            "num_questions": 3,
            "max_participants": 5
        }
        
        success, response = self.run_test("Create Group Quiz", "POST", "quiz/group/create", 200, data=group_quiz_data)
        if success and 'quiz_id' in response:
            print(f"   Created group quiz with ID: {response['quiz_id']}")
            print(f"   Room ID: {response.get('room_id', 'N/A')}")
            print(f"   Duration: {response.get('duration_minutes', 0)} minutes")
            return True, response
        return False, {}

    def test_current_affairs_news(self):
        """Test getting current affairs news"""
        success, response = self.run_test("Get Current Affairs", "GET", "news/current-affairs", 200)
        if success:
            print(f"   Retrieved {len(response)} news items")
            if response:
                print(f"   Sample news: {response[0].get('title', 'N/A')[:50]}...")
            return True, response
        return False, {}

    def test_generate_news_mcqs(self):
        """Test generating MCQs from current news"""
        success, response = self.run_test("Generate News MCQs", "POST", "news/generate-mcqs?num_questions=3", 200)
        if success and 'questions' in response:
            questions = response['questions']
            print(f"   Generated {len(questions)} news-based questions")
            print(f"   News sources used: {response.get('news_sources', 0)}")
            if questions:
                print(f"   Sample question: {questions[0].get('question_text', 'N/A')[:50]}...")
            return True, response
        return False, {}

    def test_daily_leaderboard(self):
        """Test getting daily leaderboard"""
        success, response = self.run_test("Get Daily Leaderboard", "GET", "leaderboard/daily", 200)
        if success:
            leaderboard = response.get('leaderboard', [])
            print(f"   Leaderboard entries: {len(leaderboard)}")
            print(f"   Total participants: {response.get('total_participants', 0)}")
            if leaderboard:
                top_user = leaderboard[0]
                print(f"   Top user: {top_user.get('name', 'N/A')} with {top_user.get('points', 0)} points")
            return True, response
        return False, {}

def main():
    print("🚀 Starting AI Micro-Learning Backend API Tests")
    print("=" * 60)
    
    tester = AILearningAPITester()
    
    # Test sequence
    tests = [
        ("Health Check", tester.test_health_check),
        ("Exam Types", tester.test_get_exam_types),
        ("Topics", lambda: tester.test_get_topics("UPSC")),
        ("Create User", tester.test_create_user),
        ("Get User", tester.test_get_user),
        ("Generate Quiz", tester.test_generate_quiz),
        ("Submit Quiz", tester.test_submit_quiz),
        ("Dashboard", tester.test_get_dashboard),
        ("Generate Concepts", tester.test_generate_concepts),
        ("Get Concepts", tester.test_get_concepts),
        ("Adaptive Quiz", tester.test_adaptive_quiz),
        ("Daily Quiz", tester.test_daily_quiz),
        ("Live Quizzes", tester.test_live_quizzes),
        ("Create Group Quiz", tester.test_create_group_quiz),
        ("Current Affairs News", tester.test_current_affairs_news),
        ("Generate News MCQs", tester.test_generate_news_mcqs),
        ("Daily Leaderboard", tester.test_daily_leaderboard),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            success, _ = test_func()
            if not success:
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())