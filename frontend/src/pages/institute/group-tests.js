import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { PlusIcon, UserGroupIcon, PlayIcon, ClockIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../../store/authStore';
import BackButton from '../../components/common/BackButton';
import axios from 'axios';

export default function InstituteGroupTests() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [groupTests, setGroupTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'institute') {
      router.push('/dashboard');
      return;
    }
    fetchGroupTests();
  }, [isAuthenticated, user]);

  const fetchGroupTests = async () => {
    try {
      const response = await axios.get('/api/tests?testType=group', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGroupTests(response.data.tests);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching group tests:', error);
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
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Group Tests</h1>
            <p className="text-neutral-600">Real-time collaborative testing for all students</p>
          </div>
          <button
            onClick={() => router.push('/institute/tests/create?type=group')}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Group Test
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groupTests.map((test) => (
            <div key={test.id} className="card-hover">
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">{test.title}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  test.scheduled_at && new Date(test.scheduled_at) > new Date()
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-green-100 text-green-800'
                }`}>
                  {test.scheduled_at && new Date(test.scheduled_at) > new Date() ? 'Scheduled' : 'Live'}
                </span>
              </div>
              
              <p className="text-neutral-600 text-sm mb-4">{test.description}</p>
              
              <div className="flex items-center space-x-4 text-sm text-neutral-500 mb-4">
                <div className="flex items-center">
                  <ClockIcon className="w-4 h-4 mr-1" />
                  {test.duration_minutes} min
                </div>
                <div className="flex items-center">
                  <UserGroupIcon className="w-4 h-4 mr-1" />
                  {test.attempt_count || 0} participants
                </div>
              </div>

              {test.scheduled_at && (
                <div className="text-sm text-neutral-600 mb-4">
                  Scheduled: {new Date(test.scheduled_at).toLocaleString()}
                </div>
              )}
              
              <div className="flex space-x-2">
                <button
                  onClick={() => router.push(`/institute/group-tests/${test.id}`)}
                  className="btn-primary flex-1 text-sm flex items-center justify-center"
                >
                  <PlayIcon className="w-4 h-4 mr-1" />
                  Manage Test
                </button>
                <button
                  onClick={() => router.push(`/institute/group-tests/${test.id}/leaderboard`)}
                  className="btn-secondary text-sm"
                >
                  Results
                </button>
              </div>
            </div>
          ))}
        </div>

        {groupTests.length === 0 && (
          <div className="text-center py-12">
            <UserGroupIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No group tests created</h3>
            <p className="text-neutral-500">Create your first real-time group test.</p>
          </div>
        )}
      </div>
    </div>
  );
}