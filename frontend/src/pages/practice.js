import { useState, useEffect } from 'react';
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  BookOpenIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function Practice() {
  const [questions, setQuestions] = useState([]);
  const [filters, setFilters] = useState({
    exam: '',
    subject: '',
    topic: '',
    difficulty: '',
    year: '',
    type: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuestions();
  }, [filters, searchQuery]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      // Mock data - replace with actual API call
      const mockQuestions = [
        {
          id: 1,
          exam: 'UPSC',
          subject: 'History',
          topic: 'Ancient India',
          difficulty: 'Medium',
          year: 2023,
          type: 'MCQ',
          question_text: 'Which of the following was the capital of the Mauryan Empire?',
          options: ['Pataliputra', 'Taxila', 'Ujjain', 'Kaushambi'],
          correct_option: 0,
          explanation: 'Pataliputra (modern-day Patna) was the capital of the Mauryan Empire, established by Chandragupta Maurya.',
          time_limit: 120
        },
        {
          id: 2,
          exam: 'UPSC',
          subject: 'Geography',
          topic: 'Physical Geography',
          difficulty: 'Easy',
          year: 2022,
          type: 'MCQ',
          question_text: 'Which is the longest river in India?',
          options: ['Yamuna', 'Ganga', 'Godavari', 'Krishna'],
          correct_option: 1,
          explanation: 'The Ganga is the longest river in India, flowing for about 2,525 kilometers.',
          time_limit: 90
        }
      ];
      
      setQuestions(mockQuestions);
      if (mockQuestions.length > 0 && !currentQuestion) {
        setCurrentQuestion(mockQuestions[0]);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setLoading(false);
    }
  };

  const handleAnswerSelect = (optionIndex) => {
    setSelectedAnswer(optionIndex);
  };

  const handleSubmitAnswer = () => {
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    const currentIndex = questions.findIndex(q => q.id === currentQuestion.id);
    const nextIndex = (currentIndex + 1) % questions.length;
    setCurrentQuestion(questions[nextIndex]);
    setSelectedAnswer(null);
    setShowExplanation(false);
  };

  const handlePreviousQuestion = () => {
    const currentIndex = questions.findIndex(q => q.id === currentQuestion.id);
    const prevIndex = (currentIndex - 1 + questions.length) % questions.length;
    setCurrentQuestion(questions[prevIndex]);
    setSelectedAnswer(null);
    setShowExplanation(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Practice Questions</h1>
        <p className="text-neutral-600">Practice with our comprehensive question bank</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <div className="flex items-center mb-4">
              <FunnelIcon className="w-5 h-5 text-neutral-400 mr-2" />
              <h2 className="text-lg font-semibold text-neutral-900">Filters</h2>
            </div>

            {/* Search */}
            <div className="mb-4">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Filter Options */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Exam</label>
                <select
                  value={filters.exam}
                  onChange={(e) => setFilters({...filters, exam: e.target.value})}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">All Exams</option>
                  <option value="UPSC">UPSC</option>
                  <option value="SSC">SSC</option>
                  <option value="Banking">Banking</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Subject</label>
                <select
                  value={filters.subject}
                  onChange={(e) => setFilters({...filters, subject: e.target.value})}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">All Subjects</option>
                  <option value="History">History</option>
                  <option value="Geography">Geography</option>
                  <option value="Polity">Polity</option>
                  <option value="Economics">Economics</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Difficulty</label>
                <select
                  value={filters.difficulty}
                  onChange={(e) => setFilters({...filters, difficulty: e.target.value})}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">All Levels</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Year</label>
                <select
                  value={filters.year}
                  onChange={(e) => setFilters({...filters, year: e.target.value})}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">All Years</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                  <option value="2021">2021</option>
                </select>
              </div>
            </div>

            {/* Question Stats */}
            <div className="mt-6 pt-6 border-t border-neutral-200">
              <h3 className="text-sm font-medium text-neutral-700 mb-3">Question Bank</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Total Questions</span>
                  <span className="font-medium">{questions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Attempted</span>
                  <span className="font-medium">0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Correct</span>
                  <span className="font-medium text-green-600">0</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Question Area */}
        <div className="lg:col-span-3">
          {currentQuestion ? (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200">
              {/* Question Header */}
              <div className="p-6 border-b border-neutral-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800">
                      {currentQuestion.exam}
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-neutral-100 text-neutral-800">
                      {currentQuestion.subject}
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                      {currentQuestion.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-neutral-500">
                    <ClockIcon className="w-4 h-4 mr-1" />
                    {currentQuestion.time_limit}s
                  </div>
                </div>
                <h2 className="text-xl font-semibold text-neutral-900">
                  Question {questions.findIndex(q => q.id === currentQuestion.id) + 1} of {questions.length}
                </h2>
              </div>

              {/* Question Content */}
              <div className="p-6">
                <p className="text-lg text-neutral-900 mb-6 leading-relaxed">
                  {currentQuestion.question_text}
                </p>

                {/* Options */}
                <div className="space-y-3 mb-6">
                  {currentQuestion.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => !showExplanation && handleAnswerSelect(index)}
                      disabled={showExplanation}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${
                        showExplanation
                          ? index === currentQuestion.correct_option
                            ? 'bg-green-100 border-green-300 text-green-800'
                            : index === selectedAnswer && index !== currentQuestion.correct_option
                            ? 'bg-red-100 border-red-300 text-red-800'
                            : 'bg-neutral-100 border-neutral-300 text-neutral-600'
                          : selectedAnswer === index
                          ? 'bg-primary-100 border-primary-300 text-primary-800'
                          : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center">
                        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-neutral-200 text-neutral-700 font-medium mr-3">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span>{option}</span>
                        {showExplanation && index === currentQuestion.correct_option && (
                          <CheckCircleIcon className="w-5 h-5 text-green-600 ml-auto" />
                        )}
                        {showExplanation && index === selectedAnswer && index !== currentQuestion.correct_option && (
                          <XCircleIcon className="w-5 h-5 text-red-600 ml-auto" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Explanation */}
                {showExplanation && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">Explanation:</h4>
                    <p className="text-blue-800">{currentQuestion.explanation}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={handlePreviousQuestion}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
                  >
                    Previous
                  </button>

                  <div className="flex space-x-3">
                    {!showExplanation ? (
                      <button
                        onClick={handleSubmitAnswer}
                        disabled={selectedAnswer === null}
                        className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Submit Answer
                      </button>
                    ) : (
                      <button
                        onClick={handleNextQuestion}
                        className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                      >
                        Next Question
                      </button>
                    )}
                  </div>

                  <button
                    onClick={handleNextQuestion}
                    className="px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
                  >
                    Skip
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-12 text-center">
              <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Questions Found</h3>
              <p className="text-neutral-600">Try adjusting your filters to find questions.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}