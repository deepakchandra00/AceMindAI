import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { ArrowLeftIcon, CpuChipIcon, ChartBarIcon } from '@heroicons/react/24/outline';

export default function AdaptiveTesting() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdaptiveTests();
  }, []);

  const fetchAdaptiveTests = async () => {
    try {
      const response = await fetch('/api/adaptive-testing/tests', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setTests(data.tests || []);
    } catch (error) {
      console.error('Error fetching tests:', error);
    } finally {
      setLoading(false);
    }
  };

  const startTest = async (testId) => {
    try {
      const response = await fetch(`/api/adaptive-testing/tests/${testId}/start`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      router.push(`/adaptive-testing/${testId}`);
    } catch (error) {
      console.error('Error starting test:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => router.back()}
                className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900">Adaptive Testing</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <CpuChipIcon className="h-8 w-8 mr-3" />
              <div>
                <h2 className="text-2xl font-bold">AI-Powered Adaptive Testing</h2>
                <p className="mt-2 opacity-90">Tests that adapt to your skill level in real-time</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <div key={test.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{test.title}</h3>
                <div className="flex items-center text-sm text-gray-500">
                  <ChartBarIcon className="h-4 w-4 mr-1" />
                  {test.difficulty_range}
                </div>
              </div>
              
              <p className="text-gray-600 mb-4">{test.description}</p>
              
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-gray-500">
                  <div>Subject: {test.subject}</div>
                  <div>Questions: {test.min_questions}-{test.max_questions}</div>
                </div>
                <div className="flex items-center text-sm text-green-600">
                  <ChartBarIcon className="h-4 w-4 mr-1" />
                  Adaptive
                </div>
              </div>

              <button
                onClick={() => startTest(test.id)}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                Start Adaptive Test
              </button>
            </div>
          ))}
        </div>

        {tests.length === 0 && (
          <div className="text-center py-12">
            <CpuChipIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No adaptive tests available</h3>
            <p className="mt-1 text-sm text-gray-500">Check back later for new adaptive tests.</p>
          </div>
        )}
      </div>
    </div>
  );
}