import { useState, useEffect } from 'react';
import { ChartBarIcon, TrendingUpIcon, UsersIcon, AcademicCapIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      // Mock comprehensive platform analytics
      const mockAnalytics = {
        overview: {
          total_users: 12847,
          active_users_today: 1247,
          total_institutes: 234,
          total_questions: 45678,
          tests_completed_today: 892,
          revenue_this_month: 125000
        },
        growth: {
          user_growth: 12.5,
          institute_growth: 8.3,
          revenue_growth: 15.7,
          engagement_growth: 9.2
        },
        user_distribution: {
          direct_students: 8234,
          institute_students: 3456,
          institute_admins: 234,
          super_admins: 5
        },
        subscription_distribution: {
          free: 6789,
          pro: 4567,
          enterprise: 1491
        },
        top_institutes: [
          { name: 'Elite IAS Academy', students: 456, tests: 89, revenue: 15000 },
          { name: 'Success Point Coaching', students: 389, tests: 67, revenue: 12500 },
          { name: 'Brilliant Minds Institute', students: 334, tests: 78, revenue: 11200 },
          { name: 'Career Launcher Academy', students: 298, tests: 56, revenue: 9800 },
          { name: 'Toppers Academy', students: 267, tests: 45, revenue: 8900 }
        ],
        daily_activity: [
          { date: '2024-01-10', users: 1100, tests: 45, questions: 2300 },
          { date: '2024-01-11', users: 1200, tests: 52, questions: 2500 },
          { date: '2024-01-12', users: 1150, tests: 48, questions: 2400 },
          { date: '2024-01-13', users: 1300, tests: 58, questions: 2700 },
          { date: '2024-01-14', users: 1250, tests: 55, questions: 2600 },
          { date: '2024-01-15', users: 1400, tests: 62, questions: 2900 },
          { date: '2024-01-16', users: 1247, tests: 59, questions: 2800 }
        ],
        subject_popularity: [
          { subject: 'Current Affairs', attempts: 15678, avg_score: 72.5 },
          { subject: 'History', attempts: 12456, avg_score: 68.3 },
          { subject: 'Geography', attempts: 11234, avg_score: 71.2 },
          { subject: 'Polity', attempts: 10987, avg_score: 74.8 },
          { subject: 'Economics', attempts: 9876, avg_score: 66.9 }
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
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Platform Analytics</h1>
            <p className="text-neutral-600">Comprehensive insights across the entire platform</p>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Total Users</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.total_users?.toLocaleString()}</p>
              <p className="text-sm text-green-600 flex items-center mt-1">
                <TrendingUpIcon className="w-4 h-4 mr-1" />
                +{analytics.growth?.user_growth}% growth
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary-100">
              <UsersIcon className="w-6 h-6 text-primary-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Active Institutes</p>
              <p className="text-2xl font-bold text-neutral-900">{analytics.overview?.total_institutes}</p>
              <p className="text-sm text-green-600 flex items-center mt-1">
                <TrendingUpIcon className="w-4 h-4 mr-1" />
                +{analytics.growth?.institute_growth}% growth
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <AcademicCapIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-600">Monthly Revenue</p>
              <p className="text-2xl font-bold text-neutral-900">₹{analytics.overview?.revenue_this_month?.toLocaleString()}</p>
              <p className="text-sm text-green-600 flex items-center mt-1">
                <TrendingUpIcon className="w-4 h-4 mr-1" />
                +{analytics.growth?.revenue_growth}% growth
              </p>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <ChartBarIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* User Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">User Distribution</h3>
          <div className="space-y-4">
            {Object.entries(analytics.user_distribution || {}).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-sm font-medium text-neutral-700 capitalize">
                  {type.replace('_', ' ')}
                </span>
                <div className="flex items-center">
                  <div className="w-32 bg-neutral-200 rounded-full h-2 mr-3">
                    <div 
                      className="bg-primary-600 h-2 rounded-full"
                      style={{ width: `${(count / analytics.overview?.total_users) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-neutral-900">{count.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Subscription Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Subscription Plans</h3>
          <div className="space-y-4">
            {Object.entries(analytics.subscription_distribution || {}).map(([plan, count]) => (
              <div key={plan} className="flex items-center justify-between">
                <span className="text-sm font-medium text-neutral-700 capitalize">{plan}</span>
                <div className="flex items-center">
                  <div className="w-32 bg-neutral-200 rounded-full h-2 mr-3">
                    <div 
                      className={`h-2 rounded-full ${
                        plan === 'enterprise' ? 'bg-purple-600' :
                        plan === 'pro' ? 'bg-blue-600' : 'bg-gray-600'
                      }`}
                      style={{ width: `${(count / analytics.overview?.total_users) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-neutral-900">{count.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Institutes */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6 mb-8">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Top Performing Institutes</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Institute</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Students</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Tests</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Revenue</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-neutral-200">
              {analytics.top_institutes?.map((institute, index) => (
                <tr key={index} className="hover:bg-neutral-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-sm font-bold text-primary-600">{index + 1}</span>
                      </div>
                      <div className="text-sm font-medium text-neutral-900">{institute.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-900">{institute.students}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-900">{institute.tests}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    ₹{institute.revenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subject Popularity */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Subject Performance</h3>
        <div className="space-y-4">
          {analytics.subject_popularity?.map((subject, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-neutral-900">{subject.subject}</span>
                  <span className="text-sm text-neutral-500">{subject.attempts.toLocaleString()} attempts</span>
                </div>
                <div className="flex items-center">
                  <div className="flex-1 bg-neutral-200 rounded-full h-2 mr-3">
                    <div 
                      className="bg-primary-600 h-2 rounded-full"
                      style={{ width: `${subject.avg_score}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-neutral-900">{subject.avg_score}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}