import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { SparklesIcon, BookOpenIcon, ChartBarIcon, FireIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function PersonalizedPrep() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [recommendations, setRecommendations] = useState([]);
  const [pyqQuestions, setPyqQuestions] = useState([]);
  const [dailyQuestions, setDailyQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('recommendations');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    fetchPersonalizedContent();
  }, [isAuthenticated]);

  const fetchPersonalizedContent = async () => {
    try {
      const [recResponse, pyqResponse, dailyResponse] = await Promise.all([
        axios.get('/api/ai/recommendations', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/questions?source=pyq&personalized=true', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/questions?daily=true&personalized=true', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setRecommendations(recResponse.data.recommendations);
      setPyqQuestions(pyqResponse.data.questions);
      setDailyQuestions(dailyResponse.data.questions);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching personalized content:', error);
      setLoading(false);
    }
  };

  const generatePersonalizedQuestions = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/ai/generate-personalized', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setDailyQuestions(response.data.questions);
      setLoading(false);
    } catch (error) {
      console.error('Error generating questions:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Personalized AI Prep</h1>
            <p className="text-neutral-600">AI-powered exam preparation tailored for you</p>
          </div>
          <button
            onClick={generatePersonalizedQuestions}
            className="btn-primary flex items-center"
          >
            <SparklesIcon className="w-5 h-5 mr-2" />
            Generate New Questions
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: 'recommendations', label: 'AI Recommendations', icon: SparklesIcon },
            { id: 'pyq', label: 'Previous Years (10Y)', icon: BookOpenIcon },
            { id: 'daily', label: 'Daily Questions', icon: FireIcon }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {activeTab === 'recommendations' && (
          <div className="space-y-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">AI Study Recommendations</h3>
              <div className="space-y-4">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="p-4 border border-neutral-200 rounded-xl">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-neutral-900">{rec.content.title}</h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        rec.priority === 1 ? 'bg-red-100 text-red-800' :
                        rec.priority === 2 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {rec.priority === 1 ? 'High' : rec.priority === 2 ? 'Medium' : 'Low'} Priority
                      </span>
                    </div>
                    <p className="text-neutral-600 text-sm">{rec.content.description}</p>
                    <div className="mt-3">
                      <button className="btn-primary text-sm">
                        Start Practice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pyq' && (
          <div className="space-y-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Previous Year Questions (Last 10 Years)</h3>
              <div className="space-y-4">
                {pyqQuestions.map((question) => (
                  <QuestionCard key={question.id} question={question} />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'daily' && (
          <div className="space-y-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Daily Updated Questions</h3>
              <div className="space-y-4">
                {dailyQuestions.map((question) => (
                  <QuestionCard key={question.id} question={question} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Performance Insights */}
        <div className="card mt-8">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <ChartBarIcon className="w-5 h-5 mr-2" />
            Performance Insights
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600 mb-1">78%</div>
              <div className="text-sm text-neutral-600">Overall Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 mb-1">12</div>
              <div className="text-sm text-neutral-600">Day Streak</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 mb-1">156</div>
              <div className="text-sm text-neutral-600">Questions Today</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const QuestionCard = ({ question }) => {
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);

  const handleSubmit = () => {
    setShowResult(true);
  };

  return (
    <div className="p-4 border border-neutral-200 rounded-xl">
      <div className="flex items-start justify-between mb-4">
        <h4 className="font-medium text-neutral-900 flex-1">{question.question_text}</h4>
        <div className="flex items-center space-x-2 text-sm text-neutral-500">
          <span>{question.year}</span>
          <span>•</span>
          <span>Difficulty: {question.difficulty_level}/5</span>
        </div>
      </div>

      {question.options && (
        <div className="space-y-2 mb-4">
          {question.options.map((option, index) => {
            const letter = String.fromCharCode(65 + index);
            return (
              <button
                key={index}
                onClick={() => setSelectedAnswer(letter)}
                disabled={showResult}
                className={`w-full p-3 text-left rounded-lg border transition-colors ${
                  selectedAnswer === letter
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-neutral-200 hover:border-neutral-300'
                } ${showResult ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span className="font-medium mr-2">{letter})</span>
                {option}
              </button>
            );
          })}
        </div>
      )}

      {!showResult ? (
        <button
          onClick={handleSubmit}
          disabled={!selectedAnswer}
          className="btn-primary text-sm disabled:opacity-50"
        >
          Submit Answer
        </button>
      ) : (
        <div className="bg-neutral-100 p-3 rounded-lg">
          <p className="font-medium mb-2">
            {selectedAnswer === question.correct_answer ? '✅ Correct!' : '❌ Incorrect'}
          </p>
          <p className="text-sm text-neutral-600">
            Correct Answer: {question.correct_answer}
          </p>
          {question.explanation && (
            <p className="text-sm text-neutral-600 mt-2">{question.explanation}</p>
          )}
        </div>
      )}
    </div>
  );
};