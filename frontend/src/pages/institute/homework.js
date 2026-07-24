import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { PlusIcon, BookOpenIcon, CalendarIcon, SparklesIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../../store/authStore';
import BackButton from '../../components/common/BackButton';
import axios from 'axios';

export default function InstituteHomework() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'institute') {
      router.push('/dashboard');
      return;
    }
    fetchHomework();
  }, [isAuthenticated, user]);

  const fetchHomework = async () => {
    try {
      const response = await axios.get('/api/homework', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHomework(response.data.homework);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching homework:', error);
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
        <BackButton href="/dashboard" />
        <div className="flex justify-between items-center mb-8 mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Homework Management</h1>
            <p className="text-neutral-600">Assign homework and track student progress</p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Homework
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {homework.map((hw) => (
            <div key={hw.id} className="card-hover">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">{hw.title}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  new Date(hw.due_date) > new Date() 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {new Date(hw.due_date) > new Date() ? 'Active' : 'Overdue'}
                </span>
              </div>
              
              <p className="text-neutral-600 text-sm mb-4">{hw.description}</p>
              
              <div className="flex items-center space-x-4 text-sm text-neutral-500 mb-4">
                <div className="flex items-center">
                  <BookOpenIcon className="w-4 h-4 mr-1" />
                  {hw.subject}
                </div>
                <div className="flex items-center">
                  <CalendarIcon className="w-4 h-4 mr-1" />
                  {new Date(hw.due_date).toLocaleDateString()}
                </div>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => router.push(`/institute/homework/${hw.id}`)}
                  className="btn-primary flex-1 text-sm"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>

        {homework.length === 0 && (
          <div className="text-center py-12">
            <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No homework assigned</h3>
            <p className="text-neutral-500">Create your first homework assignment.</p>
          </div>
        )}

        {showCreateForm && (
          <CreateHomeworkModal
            onClose={() => setShowCreateForm(false)}
            onCreated={fetchHomework}
            token={token}
          />
        )}
      </div>
    </div>
  );
}

const CreateHomeworkModal = ({ onClose, onCreated, token }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',
    topic: '',
    dueDate: '',
    notes: '',
    generateAIQuestions: false
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('/api/homework', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onCreated();
      onClose();
    } catch (error) {
      console.error('Error creating homework:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-2xl mx-4">
        <h3 className="text-lg font-semibold mb-4">Create Homework Assignment</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Homework Title"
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

          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Subject"
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              className="input-field"
              required
            />
            <input
              type="text"
              placeholder="Topic"
              value={formData.topic}
              onChange={(e) => setFormData({...formData, topic: e.target.value})}
              className="input-field"
            />
          </div>

          <input
            type="datetime-local"
            value={formData.dueDate}
            onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
            className="input-field"
            required
          />

          <textarea
            placeholder="Additional Notes"
            value={formData.notes}
            onChange={(e) => setFormData({...formData, notes: e.target.value})}
            className="input-field"
            rows={2}
          />

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="generateAI"
              checked={formData.generateAIQuestions}
              onChange={(e) => setFormData({...formData, generateAIQuestions: e.target.checked})}
              className="rounded"
            />
            <label htmlFor="generateAI" className="text-sm font-medium flex items-center">
              <SparklesIcon className="w-4 h-4 mr-1" />
              Generate AI Questions
            </label>
          </div>
          
          <div className="flex space-x-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1"
            >
              {loading ? 'Creating...' : 'Create Homework'}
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