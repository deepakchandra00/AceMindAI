import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { ClockIcon, UserGroupIcon, PlayIcon, EyeIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import BackButton from '../components/common/BackButton';
import axios from 'axios';

export default function Tests() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    fetchTests();
  }, [isAuthenticated]);

  const fetchTests = async () => {
    try {
      const response = await axios.get('/api/tests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTests(response.data.tests);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tests:', error);
      setLoading(false);
    }
  };

  const startTest = async (testId) => {
    try {
      const response = await axios.post(`/api/tests/${testId}/start`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      router.push(`/test/${testId}`);
    } catch (error) {
      console.error('Error starting test:', error);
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
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <BackButton href="/dashboard" />
          <div className="mt-4">
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Mock Tests</h1>
            <p className="text-neutral-600">Take full-length mock examinations to test your preparation</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <motion.div
              key={test.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-hover"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-900">{test.title}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  test.test_type === 'live' ? 'bg-red-100 text-red-800' :
                  test.test_type === 'mock' ? 'bg-blue-100 text-blue-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {test.test_type.toUpperCase()}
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
                  {test.total_questions} questions
                </div>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => startTest(test.id)}
                  className="btn-primary flex-1 text-sm flex items-center justify-center"
                >
                  <PlayIcon className="w-4 h-4 mr-1" />
                  Start Test
                </button>
                <button
                  onClick={() => router.push(`/test/${test.id}/results`)}
                  className="btn-secondary text-sm flex items-center justify-center px-3"
                >
                  <EyeIcon className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {tests.length === 0 && (
          <div className="text-center py-12">
            <ClockIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No tests available</h3>
            <p className="text-neutral-500">Check back later for new mock tests.</p>
          </div>
        )}
      </div>
    </div>
  );
}