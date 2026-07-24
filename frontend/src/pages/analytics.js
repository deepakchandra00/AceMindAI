import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { ChartBarIcon, TrophyIcon, FireIcon, BookOpenIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import BackButton from '../components/common/BackButton';
import axios from 'axios';

export default function Analytics() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [analytics, setAnalytics] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    fetchAnalytics();
  }, [isAuthenticated]);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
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
        <div className="mb-8">
          <BackButton href="/dashboard" />
          <div className="mt-4">
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Performance Analytics</h1>
            <p className="text-neutral-600">Track your progress and identify improvement areas</p>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-primary-100">
                <BookOpenIcon className="w-6 h-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-600">Questions Attempted</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {analytics.total_questions_attempted || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-secondary-100">
                <ChartBarIcon className="w-6 h-6 text-secondary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-600">Overall Accuracy</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {analytics.accuracy_percentage || 0}%
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-orange-100">
                <FireIcon className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-600">Current Streak</p>
                <p className="text-2xl font-bold text-neutral-900">
                  {analytics.streak_days || 0} days
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="p-3 rounded-xl bg-accent-100">
                <TrophyIcon className="w-6 h-6 text-accent-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-neutral-600">Rank</p>
                <p className="text-2xl font-bold text-neutral-900">
                  #{analytics.rank || 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Subject-wise Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="card">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">Subject Performance</h3>
            <div className="space-y-4">
              {analytics.subject_analytics?.map((subject) => (
                <div key={subject.subject} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-neutral-900">{subject.subject}</p>
                    <p className="text-sm text-neutral-500">
                      {subject.total_questions} questions
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-neutral-900">
                      {subject.accuracy_percentage}%
                    </p>
                    <div className="w-20 bg-neutral-200 rounded-full h-2">
                      <div 
                        className="bg-primary-600 h-2 rounded-full"
                        style={{ width: `${subject.accuracy_percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">Weak Areas</h3>
            <div className="space-y-3">
              {analytics.weak_areas?.map((area, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <span className="text-sm font-medium text-red-800">{area}</span>
                  <button className="text-xs text-red-600 hover:text-red-800">
                    Practice
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {analytics.recent_tests?.map((test) => (
              <div key={test.id} className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                <div>
                  <p className="font-medium text-neutral-900">{test.title}</p>
                  <p className="text-sm text-neutral-500">
                    {new Date(test.submitted_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-neutral-900">{test.percentage}%</p>
                  <p className="text-sm text-neutral-500">
                    {test.correct_answers}/{test.total_questions}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}