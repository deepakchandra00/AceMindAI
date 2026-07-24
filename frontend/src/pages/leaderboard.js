import { useState, useEffect } from 'react';
import { TrophyIcon, StarIcon } from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('global');

  useEffect(() => {
    fetchLeaderboard();
  }, [activeTab]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      // Mock data - replace with actual API call
      const mockData = [
        {
          rank_position: 1,
          user_name: "Priya Sharma",
          metric_value: 2450,
          avatar_url: null
        },
        {
          rank_position: 2,
          user_name: "Rahul Kumar",
          metric_value: 2380,
          avatar_url: null
        },
        {
          rank_position: 3,
          user_name: "Anjali Singh",
          metric_value: 2320,
          avatar_url: null
        },
        {
          rank_position: 4,
          user_name: "You",
          metric_value: 2250,
          avatar_url: null,
          is_current_user: true
        }
      ];
      
      setLeaderboard(mockData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoading(false);
    }
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  const getRankColor = (rank) => {
    if (rank === 1) return 'text-yellow-600 bg-yellow-50';
    if (rank === 2) return 'text-gray-600 bg-gray-50';
    if (rank === 3) return 'text-orange-600 bg-orange-50';
    return 'text-neutral-600 bg-neutral-50';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Leaderboard</h1>
        <p className="text-neutral-600">See how you rank among other learners</p>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'global', name: 'Global' },
              { id: 'institute', name: 'Institute' },
              { id: 'weekly', name: 'This Week' },
              { id: 'monthly', name: 'This Month' }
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

      {/* Top 3 Podium */}
      <div className="mb-8">
        <div className="flex items-end justify-center space-x-4">
          {leaderboard.slice(0, 3).map((user, index) => {
            const positions = [1, 0, 2]; // Center, Left, Right
            const actualIndex = positions[index];
            const heights = ['h-32', 'h-40', 'h-24'];
            
            return (
              <div key={user.rank_position} className="text-center">
                <div className="mb-4">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <span className="text-lg font-bold text-primary-600">
                      {user.user_name.charAt(0)}
                    </span>
                  </div>
                  <p className="font-semibold text-neutral-900">{user.user_name}</p>
                  <p className="text-sm text-neutral-600">{user.metric_value} pts</p>
                </div>
                <div className={`${heights[actualIndex]} w-20 ${getRankColor(user.rank_position)} rounded-t-lg flex items-end justify-center pb-2`}>
                  <span className="text-2xl">{getRankIcon(user.rank_position)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Leaderboard */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-neutral-900 mb-4">Full Rankings</h3>
          
          <div className="space-y-3">
            {leaderboard.map((user) => (
              <div
                key={user.rank_position}
                className={`flex items-center justify-between p-4 rounded-lg ${
                  user.is_current_user 
                    ? 'bg-primary-50 border border-primary-200' 
                    : 'bg-neutral-50'
                }`}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${getRankColor(user.rank_position)}`}>
                    {user.rank_position <= 3 ? getRankIcon(user.rank_position) : user.rank_position}
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="font-medium text-primary-600">
                        {user.user_name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className={`font-medium ${user.is_current_user ? 'text-primary-900' : 'text-neutral-900'}`}>
                        {user.user_name}
                        {user.is_current_user && (
                          <span className="ml-2 text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded-full">
                            You
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <StarIcon className="w-4 h-4 text-yellow-500" />
                  <span className={`font-bold ${user.is_current_user ? 'text-primary-600' : 'text-neutral-900'}`}>
                    {user.metric_value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {leaderboard.length === 0 && (
        <div className="text-center py-12">
          <TrophyIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Rankings Available</h3>
          <p className="text-neutral-600">Complete some tests to see your ranking!</p>
        </div>
      )}
    </div>
  );
}