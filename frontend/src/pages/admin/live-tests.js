import { useState, useEffect } from 'react';
import { PlayIcon, PauseIcon, StopIcon, UsersIcon, ClockIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function AdminLiveTests() {
  const [liveSessions, setLiveSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLiveSessions();
    const interval = setInterval(fetchLiveSessions, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchLiveSessions = async () => {
    try {
      // Mock real-time data
      const mockSessions = [
        {
          id: 1,
          test_title: 'UPSC Mock Test - Live Session',
          session_code: 'LIVE001',
          status: 'active',
          current_question: 15,
          total_questions: 100,
          participants: 247,
          started_at: new Date(Date.now() - 45 * 60 * 1000),
          duration_minutes: 120,
          institute_name: 'Elite IAS Academy'
        },
        {
          id: 2,
          test_title: 'Current Affairs Quiz',
          session_code: 'LIVE002',
          status: 'waiting',
          current_question: 0,
          total_questions: 50,
          participants: 89,
          started_at: null,
          duration_minutes: 60,
          institute_name: 'Success Point Coaching'
        },
        {
          id: 3,
          test_title: 'History Battle Royale',
          session_code: 'LIVE003',
          status: 'completed',
          current_question: 30,
          total_questions: 30,
          participants: 156,
          started_at: new Date(Date.now() - 2 * 60 * 60 * 1000),
          duration_minutes: 45,
          institute_name: 'Global Test Platform'
        }
      ];
      
      setLiveSessions(mockSessions);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching live sessions:', error);
      setLoading(false);
    }
  };

  const controlSession = async (sessionId, action) => {
    try {
      // Mock API call
      console.log(`${action} session ${sessionId}`);
      // In real implementation, this would call the API
      fetchLiveSessions();
    } catch (error) {
      console.error('Error controlling session:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'waiting': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'paused': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (startTime, durationMinutes) => {
    if (!startTime) return `${durationMinutes} min`;
    
    const elapsed = Math.floor((Date.now() - new Date(startTime)) / 60000);
    const remaining = Math.max(0, durationMinutes - elapsed);
    return `${remaining} min remaining`;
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
        <div className="mt-4">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Live Test Monitor</h1>
          <p className="text-neutral-600">Monitor and control real-time test sessions</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-green-100">
              <PlayIcon className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Active Sessions</p>
              <p className="text-2xl font-bold text-neutral-900">
                {liveSessions.filter(s => s.status === 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-yellow-100">
              <ClockIcon className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Waiting</p>
              <p className="text-2xl font-bold text-neutral-900">
                {liveSessions.filter(s => s.status === 'waiting').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-blue-100">
              <UsersIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Total Participants</p>
              <p className="text-2xl font-bold text-neutral-900">
                {liveSessions.reduce((sum, s) => sum + s.participants, 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-gray-100">
              <StopIcon className="w-6 h-6 text-gray-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Completed</p>
              <p className="text-2xl font-bold text-neutral-900">
                {liveSessions.filter(s => s.status === 'completed').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Live Sessions */}
      <div className="space-y-4">
        {liveSessions.map((session) => (
          <div key={session.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-lg font-semibold text-neutral-900">{session.test_title}</h3>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(session.status)}`}>
                    {session.status.toUpperCase()}
                  </span>
                  {session.status === 'active' && (
                    <div className="flex items-center text-sm text-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                      LIVE
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-neutral-500">Session Code:</span>
                    <span className="ml-2 font-mono font-medium">{session.session_code}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500">Institute:</span>
                    <span className="ml-2 font-medium">{session.institute_name}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500">Participants:</span>
                    <span className="ml-2 font-medium">{session.participants}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500">Duration:</span>
                    <span className="ml-2 font-medium">{formatDuration(session.started_at, session.duration_minutes)}</span>
                  </div>
                </div>

                {session.status === 'active' && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-neutral-600">Progress</span>
                      <span className="font-medium">{session.current_question}/{session.total_questions}</span>
                    </div>
                    <div className="w-full bg-neutral-200 rounded-full h-2">
                      <div 
                        className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(session.current_question / session.total_questions) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                {session.status === 'waiting' && (
                  <button
                    onClick={() => controlSession(session.id, 'start')}
                    className="flex items-center px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
                  >
                    <PlayIcon className="w-4 h-4 mr-1" />
                    Start
                  </button>
                )}
                
                {session.status === 'active' && (
                  <>
                    <button
                      onClick={() => controlSession(session.id, 'pause')}
                      className="flex items-center px-3 py-2 bg-yellow-600 text-white text-sm rounded-lg hover:bg-yellow-700"
                    >
                      <PauseIcon className="w-4 h-4 mr-1" />
                      Pause
                    </button>
                    <button
                      onClick={() => controlSession(session.id, 'stop')}
                      className="flex items-center px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                    >
                      <StopIcon className="w-4 h-4 mr-1" />
                      Stop
                    </button>
                  </>
                )}
                
                <button className="px-3 py-2 text-neutral-600 border border-neutral-300 text-sm rounded-lg hover:bg-neutral-50">
                  View Details
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {liveSessions.length === 0 && (
        <div className="text-center py-12">
          <PlayIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No live sessions</h3>
          <p className="text-neutral-600">No active test sessions at the moment.</p>
        </div>
      )}
    </div>
  );
}