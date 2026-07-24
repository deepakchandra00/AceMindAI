import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { CloudArrowUpIcon, DocumentTextIcon, PlusIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../../store/authStore';
import axios from 'axios';

export default function AdminPYQUpload() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [pyqData, setPyqData] = useState([]);
  const [showUploadForm, setShowUploadForm] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    fetchPYQData();
  }, [isAuthenticated, user]);

  const fetchPYQData = async () => {
    try {
      const response = await axios.get('/api/questions?source=pyq', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPyqData(response.data.questions);
    } catch (error) {
      console.error('Error fetching PYQ data:', error);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center">
            <button
              onClick={() => router.back()}
              className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              <ArrowLeftIcon className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Previous Year Questions</h1>
              <p className="text-neutral-600">Upload and manage previous year question papers</p>
            </div>
          </div>
          <button
            onClick={() => setShowUploadForm(true)}
            className="btn-primary flex items-center"
          >
            <CloudArrowUpIcon className="w-5 h-5 mr-2" />
            Upload PYQ
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pyqData.map((pyq) => (
            <div key={pyq.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">{pyq.source}</h3>
                <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                  {pyq.year}
                </span>
              </div>
              
              <p className="text-neutral-600 text-sm mb-4">{pyq.subject}</p>
              
              <div className="flex items-center space-x-4 text-sm text-neutral-500 mb-4">
                <div className="flex items-center">
                  <DocumentTextIcon className="w-4 h-4 mr-1" />
                  {pyq.question_type}
                </div>
                <div>
                  Difficulty: {pyq.difficulty_level}/5
                </div>
              </div>
            </div>
          ))}
        </div>

        {showUploadForm && (
          <PYQUploadModal
            onClose={() => setShowUploadForm(false)}
            onUploaded={fetchPYQData}
            token={token}
          />
        )}
      </div>
    </div>
  );
}

const PYQUploadModal = ({ onClose, onUploaded, token }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    examName: '',
    year: new Date().getFullYear(),
    subject: '',
    questions: [{ question_text: '', options: ['', '', '', ''], correct_answer: 'A', explanation: '' }]
  });

  const addQuestion = () => {
    setFormData({
      ...formData,
      questions: [...formData.questions, { 
        question_text: '', 
        options: ['', '', '', ''], 
        correct_answer: 'A', 
        explanation: '' 
      }]
    });
  };

  const updateQuestion = (index, field, value) => {
    const updatedQuestions = [...formData.questions];
    updatedQuestions[index][field] = value;
    setFormData({ ...formData, questions: updatedQuestions });
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updatedQuestions = [...formData.questions];
    updatedQuestions[qIndex].options[optIndex] = value;
    setFormData({ ...formData, questions: updatedQuestions });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('/api/quiz-parser/upload-pyq', {
        ...formData,
        examCategoryId: 1
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onUploaded();
      onClose();
    } catch (error) {
      console.error('Error uploading PYQ:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl p-6 w-full max-w-4xl mx-4 my-8">
        <h3 className="text-lg font-semibold mb-4">Upload Previous Year Questions</h3>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Exam Name (e.g., UPSC 2023)"
              value={formData.examName}
              onChange={(e) => setFormData({...formData, examName: e.target.value})}
              className="input-field"
              required
            />
            <input
              type="number"
              placeholder="Year"
              value={formData.year}
              onChange={(e) => setFormData({...formData, year: parseInt(e.target.value)})}
              className="input-field"
              required
            />
            <input
              type="text"
              placeholder="Subject"
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              className="input-field"
              required
            />
          </div>

          <div className="space-y-6 max-h-96 overflow-y-auto">
            {formData.questions.map((question, qIndex) => (
              <div key={qIndex} className="border border-neutral-200 rounded-xl p-4">
                <h4 className="font-medium mb-3">Question {qIndex + 1}</h4>
                
                <textarea
                  placeholder="Question text"
                  value={question.question_text}
                  onChange={(e) => updateQuestion(qIndex, 'question_text', e.target.value)}
                  className="input-field mb-3"
                  rows={2}
                  required
                />

                <div className="grid grid-cols-2 gap-2 mb-3">
                  {question.options.map((option, optIndex) => (
                    <input
                      key={optIndex}
                      type="text"
                      placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                      value={option}
                      onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
                      className="input-field"
                      required
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <select
                    value={question.correct_answer}
                    onChange={(e) => updateQuestion(qIndex, 'correct_answer', e.target.value)}
                    className="input-field"
                    required
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                  
                  <input
                    type="text"
                    placeholder="Explanation (optional)"
                    value={question.explanation}
                    onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addQuestion}
            className="btn-secondary flex items-center"
          >
            <PlusIcon className="w-4 h-4 mr-1" />
            Add Question
          </button>
          
          <div className="flex space-x-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1"
            >
              {loading ? 'Uploading...' : 'Upload Questions'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};