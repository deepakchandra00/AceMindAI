import { useState, useEffect } from 'react';
import { 
  PlayIcon,
  UsersIcon,
  TrophyIcon,
  ClockIcon,
  FireIcon
} from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function Live() {
  const [activeQuizzes, setActiveQuizzes] = useState([]);
  const [upcomingQuizzes, setUpcomingQuizzes] = useState([]);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLiveQuizzes();
  }, []);

  const fetchLiveQuizzes = async () => {
    try {
      // Mock data - replace with actual API call
      const mockActiveQuizzes = [
        {
          id: 1,
          title: "Daily Grand Quiz - UPSC Prelims",
          description: "Test your knowledge with today's curated questions",
          participants: 1247,
          duration: 30,
          prize_pool: "₹10,000",
          status: "live",
          starts_at: new Date(),
          category: "UPSC"
        }
      ];

      const mockUpcomingQuizzes = [
        {
          id: 2,
          title: "Battle Royale - Current Affairs",
          description: "Elimination-style quiz on recent current affairs",
          participants: 0,
          max_participants: 500,
          duration: 45,
          prize_pool: "₹25,000",
          status: "upcoming",
          starts_at: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
          category: "Current Affairs"
        },
        {
          id: 3,
          title: "Speed Quiz - Mathematics",
          description: "Quick-fire math questions for competitive exams",
          participants: 0,
          max_participants: 200,
          duration: 20,
          prize_pool: "₹5,000",
          status: "upcoming",
          starts_at: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6 hours from now
          category: "Mathematics"
        }
      ];

      setActiveQuizzes(mockActiveQuizzes);
      setUpcomingQuizzes(mockUpcomingQuizzes);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching live quizzes:', error);
      setLoading(false);
    }
  };

  const joinQuiz = (quiz) => {
    setCurrentQuiz(quiz);
    // In a real app, this would connect to WebSocket and start the quiz
  };

  const formatTimeUntil = (date) => {
    const now = new Date();
    const diff = date - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (currentQuiz) {
    return <LiveQuizPlayer quiz={currentQuiz} onExit={() => setCurrentQuiz(null)} />;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Live Quizzes</h1>
        <p className="text-neutral-600">Join live competitions and win exciting prizes</p>
      </div>

      {/* Active Quizzes */}
      {activeQuizzes.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <FireIcon className="w-6 h-6 text-red-500 mr-2" />
            <h2 className="text-2xl font-bold text-neutral-900">Live Now</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeQuizzes.map((quiz) => (
              <div key={quiz.id} className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg text-white overflow-hidden">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-white bg-opacity-20">
                      {quiz.category}
                    </span>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div>
                      LIVE
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-2">{quiz.title}</h3>
                  <p className="text-red-100 mb-4">{quiz.description}</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="text-center">
                      <div className="flex items-center justify-center mb-1">
                        <UsersIcon className="w-4 h-4 mr-1" />
                        <span className="text-sm font-medium">{quiz.participants}</span>
                      </div>
                      <p className="text-xs text-red-100">Participants</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center mb-1">
                        <TrophyIcon className="w-4 h-4 mr-1" />
                        <span className="text-sm font-medium">{quiz.prize_pool}</span>
                      </div>
                      <p className="text-xs text-red-100">Prize Pool</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => joinQuiz(quiz)}
                    className="w-full bg-white text-red-600 font-semibold py-3 px-4 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Join Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Quizzes */}
      <div>
        <h2 className="text-2xl font-bold text-neutral-900 mb-6">Upcoming Quizzes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {upcomingQuizzes.map((quiz) => (
            <div key={quiz.id} className="bg-white rounded-xl shadow-lg border border-neutral-200 overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800">
                    {quiz.category}
                  </span>
                  <div className="flex items-center text-sm text-neutral-500">
                    <ClockIcon className="w-4 h-4 mr-1" />
                    {formatTimeUntil(quiz.starts_at)}
                  </div>
                </div>
                
                <h3 className="text-xl font-bold text-neutral-900 mb-2">{quiz.title}</h3>
                <p className="text-neutral-600 mb-4">{quiz.description}</p>
                
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-lg font-bold text-neutral-900">{quiz.duration}</div>
                    <p className="text-xs text-neutral-500">Minutes</p>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-neutral-900">{quiz.max_participants}</div>
                    <p className="text-xs text-neutral-500">Max Players</p>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-primary-600">{quiz.prize_pool}</div>
                    <p className="text-xs text-neutral-500">Prize Pool</p>
                  </div>
                </div>
                
                <button
                  onClick={() => {
                    // Set reminder or register for quiz
                    alert('Reminder set! You will be notified when the quiz starts.');
                  }}
                  className="w-full bg-primary-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Set Reminder
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {activeQuizzes.length === 0 && upcomingQuizzes.length === 0 && (
        <div className="text-center py-12">
          <PlayIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Live Quizzes</h3>
          <p className="text-neutral-600">Check back later for exciting live competitions!</p>
        </div>
      )}
    </div>
  );
}

function LiveQuizPlayer({ quiz, onExit }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [questions] = useState([
    {
      id: 1,
      question: "What is the capital of India?",
      options: ["Mumbai", "New Delhi", "Kolkata", "Chennai"],
      correct: 1
    },
    {
      id: 2,
      question: "Who wrote the Indian National Anthem?",
      options: ["Rabindranath Tagore", "Bankim Chandra", "Sarojini Naidu", "Mahatma Gandhi"],
      correct: 0
    }
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleNextQuestion();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestion]);

  const handleAnswerSelect = (index) => {
    setSelectedAnswer(index);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedAnswer(null);
      setTimeLeft(30);
    } else {
      // Quiz finished
      alert('Quiz completed!');
      onExit();
    }
  };

  const question = questions[currentQuestion];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Quiz Header */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">{quiz.title}</h1>
            <p className="text-neutral-600">Question {currentQuestion + 1} of {questions.length}</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-red-600">{timeLeft}s</div>
            <p className="text-sm text-neutral-500">Time Left</p>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="mt-4">
          <div className="w-full bg-neutral-200 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Question Area */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <h2 className="text-xl font-semibold text-neutral-900 mb-6">
              {question.question}
            </h2>
            
            <div className="space-y-3">
              {question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    selectedAnswer === index
                      ? 'bg-primary-100 border-primary-300 text-primary-800'
                      : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-neutral-200 text-neutral-700 font-medium mr-3">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span>{option}</span>
                  </div>
                </button>
              ))}
            </div>
            
            <div className="mt-6 flex justify-between">
              <button
                onClick={onExit}
                className="px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Exit Quiz
              </button>
              
              <button
                onClick={handleNextQuestion}
                disabled={selectedAnswer === null}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Submit & Next
              </button>
            </div>
          </div>
        </div>

        {/* Live Leaderboard */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">Live Leaderboard</h3>
            <div className="space-y-3">
              {[
                { name: "Alex Kumar", score: 850, rank: 1 },
                { name: "Priya Singh", score: 820, rank: 2 },
                { name: "Rahul Sharma", score: 800, rank: 3 },
                { name: "You", score: 750, rank: 4, isUser: true }
              ].map((player, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    player.isUser ? 'bg-primary-50 border border-primary-200' : 'bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium mr-3 ${
                      player.rank === 1 ? 'bg-yellow-400 text-yellow-900' :
                      player.rank === 2 ? 'bg-gray-400 text-gray-900' :
                      player.rank === 3 ? 'bg-orange-400 text-orange-900' :
                      'bg-neutral-300 text-neutral-700'
                    }`}>
                      {player.rank}
                    </span>
                    <span className={`font-medium ${player.isUser ? 'text-primary-900' : 'text-neutral-900'}`}>
                      {player.name}
                    </span>
                  </div>
                  <span className={`font-bold ${player.isUser ? 'text-primary-600' : 'text-neutral-600'}`}>
                    {player.score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}