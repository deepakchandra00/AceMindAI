import { useState, useEffect } from 'react';
import { PlusIcon, PlayIcon, EyeIcon, ClockIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';
import { useRouter } from 'next/router';

export default function InstituteTests() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchTests();
  }, [activeTab]);

  const fetchTests = async () => {
    try {
      setLoading(true);
      // Mock data
      const mockTests = [
        {
          id: 1,
          title: 'UPSC Prelims Mock Test 1',
          description: 'Comprehensive test covering History, Geography, and Polity',
          test_type: 'mock',
          duration_minutes: 120,
          total_questions: 100,
          access_type: 'institute',
          status: 'active',
          participants: 45,
          created_at: new Date(),
          scheduled_at: null
        },
        {
          id: 2,
          title: 'Current Affairs Weekly Quiz',
          description: 'Weekly current affairs assessment',
          test_type: 'practice',
          duration_minutes: 60,
          total_questions: 50,
          access_type: 'institute',
          status: 'active',
          participants: 67,
          created_at: new Date(),
          scheduled_at: null
        },
        {
          id: 3,
          title: 'Live Competition - History',
          description: 'Real-time competitive test on Indian History',
          test_type: 'live',
          duration_minutes: 45,
          total_questions: 30,
          access_type: 'institute',
          status: 'scheduled',
          participants: 0,
          created_at: new Date(),
          scheduled_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      ];
      
      setTests(mockTests);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tests:', error);
      setLoading(false);
    }
  };

  const filteredTests = tests.filter(test => {
    if (activeTab === 'all') return true;
    if (activeTab === 'live') return test.test_type === 'live';
    if (activeTab === 'mock') return test.test_type === 'mock';
    if (activeTab === 'practice') return test.test_type === 'practice';
    return true;
  });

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
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Test Management</h1>
            <p className="text-neutral-600">Create and manage tests for your students</p>
          </div>
          <button
            onClick={() => router.push('/institute/tests/create')}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Test
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'all', name: 'All Tests' },
              { id: 'mock', name: 'Mock Tests' },
              { id: 'practice', name: 'Practice Tests' },
              { id: 'live', name: 'Live Tests' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTests.map((test) => (
          <div key={test.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-neutral-900">{test.title}</h3>
              <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                test.test_type === 'live' ? 'bg-red-100 text-red-800' :
                test.test_type === 'mock' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
                {test.test_type.toUpperCase()}
              </span>
            </div>
            
            <p className="text-neutral-600 text-sm mb-4">{test.description}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div className="flex items-center text-neutral-500">
                <ClockIcon className="w-4 h-4 mr-1" />
                {test.duration_minutes} min
              </div>
              <div className="flex items-center text-neutral-500">
                <UserGroupIcon className="w-4 h-4 mr-1" />
                {test.total_questions} questions
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">Participants:</span>
                <span className="font-medium text-neutral-900">{test.participants}</span>
              </div>
              {test.scheduled_at && (
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-neutral-500">Scheduled:</span>
                  <span className="font-medium text-neutral-900">
                    {new Date(test.scheduled_at).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex space-x-2">
              <button
                onClick={() => router.push(`/institute/tests/${test.id}`)}
                className="flex-1 flex items-center justify-center px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
              >
                <PlayIcon className="w-4 h-4 mr-1" />
                Manage
              </button>
              <button
                onClick={() => router.push(`/institute/tests/${test.id}/results`)}
                className="px-3 py-2 text-neutral-600 border border-neutral-300 text-sm rounded-lg hover:bg-neutral-50"
              >
                <EyeIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredTests.length === 0 && (
        <div className="text-center py-12">
          <ClockIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No tests found</h3>
          <p className="text-neutral-600 mb-4">Create your first test to get started.</p>
          <button
            onClick={() => router.push('/institute/tests/create')}
            className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Test
          </button>
        </div>
      )}
    </div>
  );
}