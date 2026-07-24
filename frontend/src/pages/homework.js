import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { BookOpenIcon, CalendarIcon, CheckCircleIcon, ClockIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function StudentHomework() {
  const router = useRouter();
  const { user, isAuthenticated, token } = useAuthStore();
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      router.push('/dashboard');
      return;
    }
    fetchHomework();
  }, [isAuthenticated, user, filter]);

  const fetchHomework = async () => {
    try {
      const response = await axios.get(`/api/homework?status=${filter}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHomework(response.data.homework);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching homework:', error);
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
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">My Homework</h1>
          <p className="text-neutral-600">Complete your assignments and track progress</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'completed', label: 'Completed' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                filter === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {homework.map((hw) => {
            const isOverdue = new Date(hw.due_date) < new Date();
            const isSubmitted = hw.is_submitted;
            
            return (
              <div key={hw.id} className="card-hover">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-neutral-900">{hw.title}</h3>
                  <div className="flex items-center space-x-2">
                    {isSubmitted && (
                      <CheckCircleIcon className="w-5 h-5 text-green-500" />
                    )}
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      isSubmitted ? 'bg-green-100 text-green-800' :
                      isOverdue ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {isSubmitted ? 'Submitted' : isOverdue ? 'Overdue' : 'Pending'}
                    </span>
                  </div>
                </div>
                
                <p className="text-neutral-600 text-sm mb-4">{hw.description}</p>
                
                <div className="flex items-center space-x-4 text-sm text-neutral-500 mb-4">
                  <div className="flex items-center">
                    <BookOpenIcon className="w-4 h-4 mr-1" />
                    {hw.subject}
                  </div>
                  <div className="flex items-center">
                    <CalendarIcon className="w-4 h-4 mr-1" />
                    {new Date(hw.due_date).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm text-neutral-600 mb-4">
                  <span>Questions: {hw.total_questions}</span>
                  <div className="flex items-center">
                    <ClockIcon className="w-4 h-4 mr-1" />
                    {Math.ceil((new Date(hw.due_date) - new Date()) / (1000 * 60 * 60 * 24))} days left
                  </div>
                </div>

                {hw.notes && (
                  <div className="bg-neutral-100 p-3 rounded-lg mb-4">
                    <p className="text-sm text-neutral-700">{hw.notes}</p>
                  </div>
                )}
                
                <div className="flex space-x-2">
                  <button
                    onClick={() => router.push(`/homework/${hw.id}`)}
                    className={`flex-1 text-sm ${
                      isSubmitted ? 'btn-secondary' : 'btn-primary'
                    }`}
                  >
                    {isSubmitted ? 'View Submission' : 'Start Homework'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {homework.length === 0 && (
          <div className="text-center py-12">
            <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No homework found</h3>
            <p className="text-neutral-500">
              {filter === 'all' 
                ? 'No homework assignments available.' 
                : `No ${filter} homework assignments.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}