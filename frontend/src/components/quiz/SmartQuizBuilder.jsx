import React, { useState, useEffect } from 'react';

const SmartQuizBuilder = () => {
  const [formData, setFormData] = useState({
    title: '',
    examCategory: '',
    topics: [],
    difficulty: 'MEDIUM',
    questionCount: 20,
    durationMin: 30,
    includeWeakAreas: true
  });
  
  const [availableTopics, setAvailableTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatedQuiz, setGeneratedQuiz] = useState(null);

  const examCategories = [
    { value: 'UPSC', label: 'UPSC Civil Services' },
    { value: 'SSC', label: 'Staff Selection Commission' },
    { value: 'BANKING', label: 'Banking Exams' },
    { value: 'RAILWAYS', label: 'Railway Recruitment' },
    { value: 'IIT_JEE', label: 'IIT JEE' },
    { value: 'NEET', label: 'NEET' },
    { value: 'CAT', label: 'Common Admission Test' },
    { value: 'GATE', label: 'Graduate Aptitude Test' }
  ];

  const commonTopics = {
    UPSC: ['History', 'Geography', 'Polity', 'Economics', 'Current Affairs', 'Environment'],
    SSC: ['General Knowledge', 'Quantitative Aptitude', 'English', 'Reasoning'],
    BANKING: ['Banking Awareness', 'Financial Awareness', 'Quantitative Aptitude', 'Reasoning', 'English'],
    IIT_JEE: ['Physics', 'Chemistry', 'Mathematics'],
    NEET: ['Physics', 'Chemistry', 'Biology'],
    CAT: ['Quantitative Ability', 'Verbal Ability', 'Data Interpretation', 'Logical Reasoning'],
    GATE: ['Engineering Mathematics', 'General Aptitude', 'Technical Subject']
  };

  useEffect(() => {
    if (formData.examCategory) {
      setAvailableTopics(commonTopics[formData.examCategory] || []);
    }
  }, [formData.examCategory]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTopicToggle = (topic) => {
    setFormData(prev => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.filter(t => t !== topic)
        : [...prev.topics, topic]
    }));
  };

  const generateQuiz = async () => {
    if (!formData.title || !formData.examCategory || formData.topics.length === 0) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/v2/quizzes/generate-smart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      if (response.ok) {
        setGeneratedQuiz(data.quiz);
      } else {
        alert(data.error || 'Failed to generate quiz');
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      alert('Failed to generate quiz');
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = async () => {
    if (!generatedQuiz) return;

    try {
      const response = await fetch(`/api/v2/quizzes/${generatedQuiz.id}/start`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();
      if (response.ok) {
        // Navigate to quiz taking interface
        window.location.href = `/quiz/${data.attempt.id}`;
      }
    } catch (error) {
      console.error('Error starting quiz:', error);
    }
  };

  if (generatedQuiz) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">🎯 Smart Quiz Generated!</h2>
            <p className="text-gray-600">Your personalized quiz is ready</p>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">{generatedQuiz.title}</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{generatedQuiz.questions?.length || 0}</div>
                <div className="text-sm text-gray-600">Questions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{formData.durationMin}</div>
                <div className="text-sm text-gray-600">Minutes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{formData.difficulty}</div>
                <div className="text-sm text-gray-600">Difficulty</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{formData.topics.length}</div>
                <div className="text-sm text-gray-600">Topics</div>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-2">Topics Covered:</h4>
              <div className="flex flex-wrap gap-2">
                {formData.topics.map(topic => (
                  <span key={topic} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            {formData.includeWeakAreas && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <span className="text-yellow-600 mr-2">⚡</span>
                  <span className="text-sm text-yellow-800">
                    This quiz includes questions from your weak areas to help improve your performance
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-center space-x-4">
            <button
              onClick={() => setGeneratedQuiz(null)}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Generate New Quiz
            </button>
            <button
              onClick={startQuiz}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
            >
              Start Quiz 🚀
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">🤖 AI Smart Quiz Builder</h2>
          <p className="text-gray-600">Create personalized quizzes based on your learning needs</p>
        </div>

        <div className="space-y-6">
          {/* Quiz Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quiz Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="e.g., UPSC Prelims Practice Test"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Exam Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Exam Category *
            </label>
            <select
              value={formData.examCategory}
              onChange={(e) => handleInputChange('examCategory', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Exam Category</option>
              {examCategories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          {/* Topics */}
          {availableTopics.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Topics * (Choose at least one)
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {availableTopics.map(topic => (
                  <label key={topic} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.topics.includes(topic)}
                      onChange={() => handleTopicToggle(topic)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{topic}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Quiz Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Difficulty Level
              </label>
              <select
                value={formData.difficulty}
                onChange={(e) => handleInputChange('difficulty', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Questions
              </label>
              <input
                type="number"
                min="5"
                max="100"
                value={formData.questionCount}
                onChange={(e) => handleInputChange('questionCount', parseInt(e.target.value))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min="5"
                max="180"
                value={formData.durationMin}
                onChange={(e) => handleInputChange('durationMin', parseInt(e.target.value))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* AI Features */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">🧠 AI-Powered Features</h3>
            
            <div className="space-y-4">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.includeWeakAreas}
                  onChange={(e) => handleInputChange('includeWeakAreas', e.target.checked)}
                  className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Include Weak Areas</span>
                  <p className="text-xs text-gray-600">AI will prioritize topics where you need improvement</p>
                </div>
              </label>

              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">How AI Helps:</h4>
                <ul className="text-xs text-gray-600 space-y-1">
                  <li>• Analyzes your past performance to identify weak areas</li>
                  <li>• Selects questions that match your learning level</li>
                  <li>• Balances topics for comprehensive coverage</li>
                  <li>• Adapts difficulty based on your progress</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <div className="text-center pt-6">
            <button
              onClick={generateQuiz}
              disabled={loading || !formData.title || !formData.examCategory || formData.topics.length === 0}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg"
            >
              {loading ? (
                <span className="flex items-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Generating Smart Quiz...
                </span>
              ) : (
                '🚀 Generate Smart Quiz'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmartQuizBuilder;