import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { SparklesIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../../../store/authStore';
import BackButton from '../../../components/common/BackButton';
import axios from 'axios';

export default function GenerateQuestions() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [formData, setFormData] = useState({
    topic: '',
    difficulty: 3,
    count: 5,
    subject: ''
  });

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'institute') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, user]);

  const generateQuestions = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5001/api/questions/generate', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGeneratedQuestions(response.data.questions);
    } catch (error) {
      console.error('Error generating questions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-4xl mx-auto">
        <BackButton href="/dashboard" />
        <div className="mb-8 mt-4">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">AI Question Generator</h1>
          <p className="text-neutral-600">Generate practice questions using AI</p>
        </div>

        <div className="card mb-8">
          <form onSubmit={generateQuestions} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Topic</label>
                <input
                  type="text"
                  value={formData.topic}
                  onChange={(e) => setFormData({...formData, topic: e.target.value})}
                  placeholder="e.g., Indian History, Mathematics"
                  className="input-field"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Subject</label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  placeholder="e.g., History, Math"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Difficulty Level: {formData.difficulty}
                </label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={formData.difficulty}
                  onChange={(e) => setFormData({...formData, difficulty: parseInt(e.target.value)})}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-neutral-500 mt-1">
                  <span>Easy</span>
                  <span>Hard</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Number of Questions</label>
                <select
                  value={formData.count}
                  onChange={(e) => setFormData({...formData, count: parseInt(e.target.value)})}
                  className="input-field"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                  <option value={20}>20 Questions</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex items-center"
            >
              <SparklesIcon className="w-5 h-5 mr-2" />
              {loading ? 'Generating...' : 'Generate Questions'}
            </button>
          </form>
        </div>

        {generatedQuestions.length > 0 && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Generated Questions</h3>
            <div className="space-y-6">
              {generatedQuestions.map((question, index) => (
                <div key={question.id} className="border-b border-neutral-200 pb-4">
                  <h4 className="font-medium text-neutral-900 mb-2">
                    Q{index + 1}: {question.question_text}
                  </h4>
                  <div className="text-sm text-neutral-600">
                    Type: {question.question_type} | Difficulty: {question.difficulty_level}/5
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}