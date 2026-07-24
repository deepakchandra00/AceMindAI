import React, { useState, useEffect } from 'react';

const QuestionBank = () => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    examCategory: '',
    difficulty: '',
    questionType: '',
    year: '',
    search: '',
    isPastQuestion: false
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });
  const [selectedQuestion, setSelectedQuestion] = useState(null);

  const examCategories = [
    { value: 'UPSC', label: 'UPSC Civil Services' },
    { value: 'SSC', label: 'Staff Selection Commission' },
    { value: 'BANKING', label: 'Banking Exams' },
    { value: 'IIT_JEE', label: 'IIT JEE' },
    { value: 'NEET', label: 'NEET' },
    { value: 'CAT', label: 'Common Admission Test' }
  ];

  const years = Array.from({ length: 11 }, (_, i) => 2024 - i);

  useEffect(() => {
    fetchQuestions();
  }, [filters, pagination.page]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      params.append('page', pagination.page);
      params.append('limit', pagination.limit);

      const endpoint = filters.isPastQuestion ? '/api/v2/questions/past' : '/api/v2/questions';
      const response = await fetch(`${endpoint}?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      const data = await response.json();
      setQuestions(data.questions || []);
      setPagination(prev => ({
        ...prev,
        total: data.pagination?.total || 0,
        pages: data.pagination?.pages || 0
      }));
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleQuestionClick = async (questionId) => {
    try {
      const response = await fetch(`/api/v2/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setSelectedQuestion(data.question);
    } catch (error) {
      console.error('Failed to fetch question details:', error);
    }
  };

  const submitAnswer = async (questionId, selectedOptionId) => {
    try {
      const response = await fetch(`/api/v2/questions/${questionId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ selectedOptionId })
      });

      const data = await response.json();
      if (response.ok) {
        setSelectedQuestion(prev => ({
          ...prev,
          userAnswer: selectedOptionId,
          isCorrect: data.attempt.isCorrect,
          explanation: data.explanation
        }));
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
    }
  };

  const QuestionCard = ({ question }) => (
    <div 
      className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
      onClick={() => handleQuestionClick(question.id)}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{question.title}</h3>
          <p className="text-gray-600 text-sm line-clamp-2">{question.body}</p>
        </div>
        <div className="flex flex-col items-end space-y-2">
          {question.difficulty && (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
              question.difficulty === 'EASY' ? 'bg-green-100 text-green-800' :
              question.difficulty === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
              'bg-red-100 text-red-800'
            }`}>
              {question.difficulty}
            </span>
          )}
          {question.isAIgenerated && (
            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
              AI Generated
            </span>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center text-sm text-gray-500">
        <div className="flex space-x-4">
          {question.exam && (
            <span>📚 {question.exam.name}</span>
          )}
          {question.examPaper && (
            <span>📅 {question.examPaper.year}</span>
          )}
          {question.topic && (
            <span>🏷️ {question.topic.name}</span>
          )}
        </div>
        <span className="text-blue-600 hover:text-blue-800">View Details →</span>
      </div>
    </div>
  );

  const QuestionModal = ({ question, onClose }) => {
    const [selectedOption, setSelectedOption] = useState(null);
    const [showExplanation, setShowExplanation] = useState(false);

    const handleSubmit = () => {
      if (selectedOption) {
        submitAnswer(question.id, selectedOption);
        setShowExplanation(true);
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold text-gray-900">{question.title}</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="mb-6">
              <div className="flex flex-wrap gap-2 mb-4">
                {question.exam && (
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                    {question.exam.name}
                  </span>
                )}
                {question.difficulty && (
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    question.difficulty === 'EASY' ? 'bg-green-100 text-green-800' :
                    question.difficulty === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {question.difficulty}
                  </span>
                )}
                {question.marks && (
                  <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">
                    {question.marks} marks
                  </span>
                )}
              </div>

              <div className="prose max-w-none mb-6">
                <p className="text-gray-800 text-lg leading-relaxed">{question.body}</p>
              </div>

              {question.answerOptions && question.answerOptions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Options:</h3>
                  {question.answerOptions
                    .sort((a, b) => a.order - b.order)
                    .map((option, index) => (
                      <label
                        key={option.id}
                        className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedOption === option.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        } ${
                          showExplanation && option.isCorrect
                            ? 'border-green-500 bg-green-50'
                            : showExplanation && selectedOption === option.id && !option.isCorrect
                            ? 'border-red-500 bg-red-50'
                            : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name="answer"
                          value={option.id}
                          checked={selectedOption === option.id}
                          onChange={(e) => setSelectedOption(e.target.value)}
                          disabled={showExplanation}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="ml-3 text-gray-900">
                          <span className="font-medium">({String.fromCharCode(65 + index)})</span> {option.content}
                        </span>
                        {showExplanation && option.isCorrect && (
                          <span className="ml-auto text-green-600">✓ Correct</span>
                        )}
                      </label>
                    ))}
                </div>
              )}

              {!showExplanation && (
                <div className="mt-6">
                  <button
                    onClick={handleSubmit}
                    disabled={!selectedOption}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Submit Answer
                  </button>
                </div>
              )}

              {showExplanation && question.explanation && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Explanation:</h4>
                  <p className="text-gray-700 leading-relaxed">{question.explanation}</p>
                </div>
              )}

              {showExplanation && (
                <div className="mt-6 flex justify-between">
                  <div className={`px-4 py-2 rounded-lg ${
                    question.isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {question.isCorrect ? '✅ Correct!' : '❌ Incorrect'}
                  </div>
                  <button
                    onClick={onClose}
                    className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">📚 Question Bank</h1>
        <p className="text-gray-600">Practice with 10+ years of past questions and AI-generated content</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Exam Category</label>
            <select
              value={filters.examCategory}
              onChange={(e) => handleFilterChange('examCategory', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Categories</option>
              {examCategories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
            <select
              value={filters.difficulty}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Levels</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
            <select
              value={filters.year}
              onChange={(e) => handleFilterChange('year', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Years</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Question Type</label>
            <select
              value={filters.questionType}
              onChange={(e) => handleFilterChange('questionType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Types</option>
              <option value="MCQ">Multiple Choice</option>
              <option value="INTEGER">Integer Type</option>
              <option value="TEXT">Text Answer</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search questions..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={filters.isPastQuestion}
                onChange={(e) => handleFilterChange('isPastQuestion', e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="text-sm text-gray-700">Past Questions Only</span>
            </label>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex justify-between items-center">
          <p className="text-gray-600">
            Showing {questions.length} of {pagination.total} questions
          </p>
          <div className="flex space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={pagination.page === 1}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded">
              {pagination.page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.pages, prev.page + 1) }))}
              disabled={pagination.page === pagination.pages}
              className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {questions.map(question => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </div>
      )}

      {selectedQuestion && (
        <QuestionModal
          question={selectedQuestion}
          onClose={() => setSelectedQuestion(null)}
        />
      )}
    </div>
  );
};

export default QuestionBank;