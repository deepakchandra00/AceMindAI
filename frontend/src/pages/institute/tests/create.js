import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { PlusIcon, SparklesIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../../../store/authStore';
import BackButton from '../../../components/common/BackButton';
import axios from 'axios';

export default function CreateTest() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [showQuizParser, setShowQuizParser] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    testType: 'mock',
    durationMinutes: 60,
    isScheduled: false,
    scheduledAt: '',
    isGroupTest: false
  });

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'institute') {
      router.push('/dashboard');
      return;
    }
    fetchQuestions();
  }, [isAuthenticated, user]);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get('/api/questions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQuestions(response.data.questions);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (selectedQuestions.length === 0) {
      alert('Please select at least one question');
      return;
    }

    setLoading(true);
    try {
      const endpoint = formData.isGroupTest ? '/api/group-tests' : '/api/tests';
      
      await axios.post(endpoint, {
        ...formData,
        questionIds: selectedQuestions.map(q => ({ id: q.id, marks: 1 })),
        examCategoryId: 1
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      router.push('/institute/tests');
    } catch (error) {
      console.error('Error creating test:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuestionSelect = (question) => {
    const isSelected = selectedQuestions.find(q => q.id === question.id);
    if (isSelected) {
      setSelectedQuestions(selectedQuestions.filter(q => q.id !== question.id));
    } else {
      setSelectedQuestions([...selectedQuestions, question]);
    }
  };

  const handleQuizParsed = (parsedQuestions) => {
    setQuestions([...questions, ...parsedQuestions]);
    setShowQuizParser(false);
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-6xl mx-auto">
        <BackButton href="/dashboard" />
        <div className="mb-8 mt-4">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Create Test</h1>
          <p className="text-neutral-600">Create mock tests and group assessments</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Test Configuration */}
          <div className="lg:col-span-1">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Test Configuration</h3>
              <form onSubmit={handleCreateTest} className="space-y-4">
                <input
                  type="text"
                  placeholder="Test Title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="input-field"
                  required
                />
                
                <textarea
                  placeholder="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="input-field"
                  rows={3}
                />

                <select
                  value={formData.testType}
                  onChange={(e) => setFormData({...formData, testType: e.target.value})}
                  className="input-field"
                >
                  <option value="mock">Mock Test</option>
                  <option value="practice">Practice Test</option>
                  <option value="daily">Daily Test</option>
                </select>

                <input
                  type="number"
                  placeholder="Duration (minutes)"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({...formData, durationMinutes: parseInt(e.target.value)})}
                  className="input-field"
                  min="1"
                />

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isGroupTest"
                    checked={formData.isGroupTest}
                    onChange={(e) => setFormData({...formData, isGroupTest: e.target.checked})}
                    className="rounded"
                  />
                  <label htmlFor="isGroupTest" className="text-sm font-medium">Group Test (Real-time)</label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isScheduled"
                    checked={formData.isScheduled}
                    onChange={(e) => setFormData({...formData, isScheduled: e.target.checked})}
                    className="rounded"
                  />
                  <label htmlFor="isScheduled" className="text-sm font-medium">Schedule Test</label>
                </div>

                {formData.isScheduled && (
                  <input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => setFormData({...formData, scheduledAt: e.target.value})}
                    className="input-field"
                    required
                  />
                )}

                <div className="pt-4 border-t">
                  <p className="text-sm text-neutral-600 mb-2">
                    Selected Questions: {selectedQuestions.length}
                  </p>
                  <button
                    type="submit"
                    disabled={loading || selectedQuestions.length === 0}
                    className="btn-primary w-full"
                  >
                    {loading ? 'Creating...' : 'Create Test'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Question Selection */}
          <div className="lg:col-span-2">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Select Questions</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowQuizParser(true)}
                    className="btn-secondary text-sm flex items-center"
                  >
                    <DocumentTextIcon className="w-4 h-4 mr-1" />
                    Parse Quiz
                  </button>
                  <button
                    onClick={() => router.push('/institute/questions/generate')}
                    className="btn-primary text-sm flex items-center"
                  >
                    <SparklesIcon className="w-4 h-4 mr-1" />
                    Generate AI
                  </button>
                </div>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {questions.map((question) => {
                  const isSelected = selectedQuestions.find(q => q.id === question.id);
                  return (
                    <div
                      key={question.id}
                      onClick={() => handleQuestionSelect(question)}
                      className={`p-4 border-2 rounded-xl cursor-pointer transition-all ${
                        isSelected 
                          ? 'border-primary-500 bg-primary-50' 
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-neutral-900 mb-2">
                            {question.question_text}
                          </p>
                          <div className="flex items-center space-x-4 text-sm text-neutral-500">
                            <span>Type: {question.question_type}</span>
                            <span>Difficulty: {question.difficulty_level}/5</span>
                            <span>Subject: {question.subject}</span>
                          </div>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? 'border-primary-500 bg-primary-500' : 'border-neutral-300'
                        }`}>
                          {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {questions.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-neutral-500">No questions available. Generate some questions first.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quiz Parser Modal */}
        {showQuizParser && (
          <QuizParserModal
            onClose={() => setShowQuizParser(false)}
            onQuizParsed={handleQuizParsed}
            token={token}
          />
        )}
      </div>
    </div>
  );
}

const QuizParserModal = ({ onClose, onQuizParsed, token }) => {
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);

  const handleParseText = async () => {
    if (!text.trim() || !subject.trim()) return;

    setLoading(true);
    try {
      const response = await axios.post('/api/quiz-parser/parse-text', {
        text,
        subject,
        topic: subject
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      onQuizParsed(response.data.questions);
    } catch (error) {
      console.error('Error parsing quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-2xl mx-4">
        <h3 className="text-lg font-semibold mb-4">Parse Quiz from Text</h3>
        
        <div className="space-y-4">
          <input
            type="text"
            placeholder="Subject (e.g., Mathematics, History)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="input-field"
          />
          
          <textarea
            placeholder="Paste your quiz text here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input-field"
            rows={8}
          />
          
          <div className="flex space-x-2">
            <button
              onClick={handleParseText}
              disabled={loading || !text.trim() || !subject.trim()}
              className="btn-primary flex-1"
            >
              {loading ? 'Parsing...' : 'Parse Quiz'}
            </button>
            <button onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};