import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { UserGroupIcon, CalendarIcon, PlayIcon, PlusIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function StudySessions() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    fetchStudySessions();
  }, [isAuthenticated]);

  const fetchStudySessions = async () => {
    try {
      const response = await axios.get('/api/study-sessions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessions(response.data.sessions);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching study sessions:', error);
      setLoading(false);
    }
  };

  const joinSession = async (sessionId) => {
    try {
      await axios.post(`/api/study-sessions/${sessionId}/join`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStudySessions();
    } catch (error) {
      console.error('Error joining session:', error);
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
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Study Sessions</h1>
            <p className="text-neutral-600">Join group study sessions with your peers</p>
          </div>
          {user?.role === 'institute' && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="btn-primary flex items-center"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Create Session
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sessions.map((session) => (
            <div key={session.id} className="card-hover">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">{session.title}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  new Date(session.scheduled_at) > new Date()
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                }`}>
                  {new Date(session.scheduled_at) > new Date() ? 'Upcoming' : 'Live'}
                </span>
              </div>
              
              <p className="text-neutral-600 text-sm mb-4">{session.description}</p>
              
              <div className="flex items-center space-x-4 text-sm text-neutral-500 mb-4">
                <div className="flex items-center">
                  <CalendarIcon className="w-4 h-4 mr-1" />
                  {new Date(session.scheduled_at).toLocaleDateString()}
                </div>
                <div className="flex items-center">
                  <UserGroupIcon className="w-4 h-4 mr-1" />
                  {session.participant_count || 0}/{session.max_participants}
                </div>
              </div>

              <div className="flex items-center justify-between text-sm text-neutral-600 mb-4">
                <span>Subject: {session.subject}</span>
                <span>{session.duration_minutes} min</span>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => joinSession(session.id)}
                  className="btn-primary flex-1 text-sm flex items-center justify-center"
                >
                  <PlayIcon className="w-4 h-4 mr-1" />
                  Join Session
                </button>
              </div>
            </div>
          ))}
        </div>

        {sessions.length === 0 && (
          <div className="text-center py-12">
            <UserGroupIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No study sessions available</h3>
            <p className="text-neutral-500">Check back later for new study sessions.</p>
          </div>
        )}

        {showCreateForm && (
          <CreateSessionModal
            onClose={() => setShowCreateForm(false)}
            onCreated={fetchStudySessions}
            token={token}
          />
        )}
      </div>
    </div>
  );
}

const CreateSessionModal = ({ onClose, onCreated, token }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',
    topic: '',
    scheduledAt: '',
    durationMinutes: 60,
    maxParticipants: 20,
    meetingLink: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('/api/study-sessions', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onCreated();
      onClose();
    } catch (error) {
      console.error('Error creating session:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-2xl mx-4">
        <h3 className="text-lg font-semibold mb-4">Create Study Session</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Session Title"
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
            value={formData.scheduledAt}
            onChange={(e) => setFormData({...formData, scheduledAt: e.target.value})}
            className="input-field"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              type="number"
              placeholder="Duration (minutes)"
              value={formData.durationMinutes}
              onChange={(e) => setFormData({...formData, durationMinutes: parseInt(e.target.value)})}
              className="input-field"
              min="15"
              max="180"
            />
            <input
              type="number"
              placeholder="Max Participants"
              value={formData.maxParticipants}
              onChange={(e) => setFormData({...formData, maxParticipants: parseInt(e.target.value)})}
              className="input-field"
              min="2"
              max="50"
            />
          </div>

          <input
            type="url"
            placeholder="Meeting Link (optional)"
            value={formData.meetingLink}
            onChange={(e) => setFormData({...formData, meetingLink: e.target.value})}
            className="input-field"
          />
          
          <div className="flex space-x-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary flex-1"
            >
              {loading ? 'Creating...' : 'Create Session'}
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