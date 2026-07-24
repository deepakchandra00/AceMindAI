import { useState, useEffect } from 'react';
import { ChartBarIcon, TrophyIcon, UserGroupIcon, ClockIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function InstituteAnalytics() {
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      // Mock data
      const mockAnalytics = {
        overview: {
          total_students: 156,
          active_students: 142,
          total_tests: 23,
          avg_performance: 76.8
        },
        student_performance: [
          { name: 'Excellent (>90%)', count: 23, percentage: 14.7 },
          { name: 'Good (70-90%)', count: 89, percentage: 57.1 },
          { name: 'Average (50-70%)', count: 34, percentage: 21.8 },
          { name: 'Below Average (<50%)', count: 10, percentage: 6.4 }
        ],
        subject_performance: [
          { subject: 'History', avg_score: 82.5, total_attempts: 234 },
          { subject: 'Geography', avg_score: 78.2, total_attempts: 198 },
          { subject: 'Polity', avg_score: 85.1, total_attempts: 267 },
          { subject: 'Economics', avg_score: 71.3, total_attempts: 156 }
        ],
        recent_tests: [
          { name: 'UPSC Mock Test 1', participants: 45, avg_score: 78.5, date: '2024-01-15' },
          { name: 'Current Affairs Quiz', participants: 67, avg_score: 82.1, date: '2024-01-14' },
          { name: 'History Chapter Test', participants: 34, avg_score: 75.8, date: '2024-01-13' }
        ]
      };
      
      setAnalytics(mockAnalytics);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setLoading(false);
    }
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
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Performance Analytics</h1>
          <p className="text-neutral-600">Detailed insights into student performance and engagement</p>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-primary-100">
              <UserGroupIcon className="w-6 h-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Total Students</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.total_students}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-green-100">
              <UserGroupIcon className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Active Students</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.active_students}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-blue-100">
              <ClockIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Total Tests</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.total_tests}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-xl bg-orange-100">
              <TrophyIcon className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-neutral-600">Avg Performance</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.avg_performance}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Student Performance Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Student Performance Distribution</h3>
          <div className="space-y-4">
            {analytics.student_performance?.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`w-4 h-4 rounded mr-3 ${
                    index === 0 ? 'bg-green-500' :
                    index === 1 ? 'bg-blue-500' :
                    index === 2 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                  <span className="text-sm font-medium text-neutral-700">{item.name}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-neutral-900">{item.count} students</span>
                  <div className="text-xs text-neutral-500">{item.percentage}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Performance */}
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Subject-wise Performance</h3>
          <div className="space-y-4">
            {analytics.subject_performance?.map((subject, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-neutral-900">{subject.subject}</p>
                  <p className="text-sm text-neutral-500">{subject.total_attempts} attempts</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-neutral-900">{subject.avg_score}%</p>
                  <div className="w-20 bg-neutral-200 rounded-full h-2">
                    <div 
                      className="bg-primary-600 h-2 rounded-full"
                      style={{ width: `${subject.avg_score}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Tests */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Recent Test Performance</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Test Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Participants</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Avg Score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-neutral-200">
              {analytics.recent_tests?.map((test, index) => (
                <tr key={index} className="hover:bg-neutral-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-neutral-900">{test.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-neutral-900">{test.participants}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-neutral-900">{test.avg_score}%</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-neutral-500">{new Date(test.date).toLocaleDateString()}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}