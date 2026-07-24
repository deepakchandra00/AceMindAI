import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  AcademicCapIcon,
  ClockIcon,
  TrophyIcon,
  FireIcon,
  BookOpenIcon,
  UserGroupIcon,
  SparklesIcon,
  CalendarIcon,
  VideoCameraIcon,
  CpuChipIcon,
  PuzzlePieceIcon,
  NewspaperIcon,
  UserIcon,
  CogIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import MobileLayout from '../components/layout/MobileLayout';

const StatCard = ({ title, value, icon: Icon, color, change }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="card hover:shadow-md transition-shadow duration-200"
  >
    <div className="flex items-center">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="ml-4">
        <p className="text-sm font-medium text-neutral-600">{title}</p>
        <p className="text-xl md:text-2xl font-bold text-neutral-900">{value}</p>
        {change && (
          <p className={`text-xs md:text-sm ${change > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {change > 0 ? '+' : ''}{change}% from last week
          </p>
        )}
      </div>
    </div>
  </motion.div>
);

const QuickAction = ({ title, description, icon: Icon, onClick, color }) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="card-hover text-left p-4 md:p-6"
  >
    <div className={`w-10 h-10 md:w-12 md:h-12 ${color} rounded-xl flex items-center justify-center mb-3 md:mb-4`}>
      <Icon className="w-5 h-5 md:w-6 md:h-6 text-white" />
    </div>
    <h3 className="text-base md:text-lg font-semibold text-neutral-900 mb-1 md:mb-2">{title}</h3>
    <p className="text-sm text-neutral-600">{description}</p>
  </motion.button>
);

export default function Dashboard() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [stats, setStats] = useState({
    questionsAttempted: 0,
    accuracy: 0,
    streak: 0,
    rank: 0
  });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    setTimeout(() => {
      setStats({
        questionsAttempted: 1247,
        accuracy: 78.5,
        streak: 12,
        rank: 156
      });
    }, 1000);
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }
console.log('User:', user);
  const getDashboardContent = () => {
    switch (user.role) {
      case 'admin':
      case 'ADMIN':
      case 'SUPER_ADMIN':
        return {
          title: user.role === 'SUPER_ADMIN' ? 'Super Admin Dashboard' : 'Admin Dashboard',
          subtitle: user.role === 'SUPER_ADMIN' ? 'Manage the entire SaaS platform' : 'Manage the entire platform',
          stats: [
            { title: 'Total Users', value: '12,847', icon: UserGroupIcon, color: 'bg-primary-500', change: 8.2 },
            { title: 'Active Institutes', value: '234', icon: AcademicCapIcon, color: 'bg-secondary-500', change: 3.1 },
            { title: 'Questions Generated', value: '45,678', icon: BookOpenIcon, color: 'bg-accent-500', change: 12.5 },
            { title: 'Tests Completed', value: '8,923', icon: TrophyIcon, color: 'bg-orange-500', change: 5.7 }
          ],
          actions: [
            {
              title: 'Super Admin Panel',
              description: 'Access super admin features',
              icon: CogIcon,
              color: 'bg-red-600',
              onClick: () => router.push('/super-admin-dashboard')
            },
            {
              title: 'Manage Users',
              description: 'View and manage all platform users',
              icon: UserGroupIcon,
              color: 'bg-primary-500',
              onClick: () => router.push('/admin/users')
            },
            {
              title: 'Manage Institutes',
              description: 'Approve, manage, and monitor institutes',
              icon: AcademicCapIcon,
              color: 'bg-secondary-500',
              onClick: () => router.push('/admin/institutes')
            },
            {
              title: 'Content Management',
              description: 'Manage daily cards, questions & AI content',
              icon: NewspaperIcon,
              color: 'bg-blue-500',
              onClick: () => router.push('/admin/content')
            },
            {
              title: 'Question Bank',
              description: 'Manage and approve questions',
              icon: BookOpenIcon,
              color: 'bg-green-500',
              onClick: () => router.push('/admin/questions')
            },
            {
              title: 'Content Crawling',
              description: 'Automated content collection & processing',
              icon: SparklesIcon,
              color: 'bg-purple-500',
              onClick: () => router.push('/admin/crawling')
            },
            {
              title: 'Live Test Monitor',
              description: 'Monitor real-time test sessions',
              icon: FireIcon,
              color: 'bg-red-500',
              onClick: () => router.push('/admin/live-tests')
            },
            {
              title: 'Platform Analytics',
              description: 'Platform-wide analytics and insights',
              icon: ChartBarIcon,
              color: 'bg-orange-500',
              onClick: () => router.push('/admin/analytics')
            },
            {
              title: 'PDF Bulk Upload',
              description: 'Upload and manage PDF question papers',
              icon: BookOpenIcon,
              color: 'bg-blue-600',
              onClick: () => router.push('/admin/pdf-upload')
            },
            {
              title: 'AI Test Generator',
              description: 'Generate tests using AI from topics',
              icon: SparklesIcon,
              color: 'bg-purple-600',
              onClick: () => router.push('/admin/ai-test-generator')
            },
            {
              title: 'Quiz Parser',
              description: 'Parse text/paste content to create tests',
              icon: PuzzlePieceIcon,
              color: 'bg-green-600',
              onClick: () => router.push('/admin/quiz-parser')
            },
            {
              title: 'System Settings',
              description: 'Configure platform settings',
              icon: CogIcon,
              color: 'bg-gray-500',
              onClick: () => router.push('/admin/settings')
            }
          ]
        };

      case 'institute':
      case 'INSTRUCTOR':
        return {
          title: `${user.instituteName || 'Institute'} Dashboard`,
          subtitle: 'Manage your students and create tests',
          stats: [
            { title: 'Total Students', value: '156', icon: UserGroupIcon, color: 'bg-primary-500', change: 4.2 },
            { title: 'Active Tests', value: '23', icon: ClockIcon, color: 'bg-secondary-500', change: 2.1 },
            { title: 'Avg Performance', value: '76.8%', icon: ChartBarIcon, color: 'bg-accent-500', change: 1.5 },
            { title: 'This Week Tests', value: '89', icon: TrophyIcon, color: 'bg-orange-500', change: 8.3 }
          ],
          actions: [
            {
              title: 'Manage Students',
              description: 'Add, view, and manage your students',
              icon: UserGroupIcon,
              color: 'bg-primary-500',
              onClick: () => router.push('/institute/students')
            },
            {
              title: 'Group Tests',
              description: 'Create real-time collaborative tests',
              icon: UserGroupIcon,
              color: 'bg-secondary-500',
              onClick: () => router.push('/institute/group-tests')
            },
            {
              title: 'Homework',
              description: 'Assign homework with AI questions',
              icon: BookOpenIcon,
              color: 'bg-accent-500',
              onClick: () => router.push('/institute/homework')
            },
            {
              title: 'Create Test',
              description: 'Create tests with AI & parsing',
              icon: AcademicCapIcon,
              color: 'bg-orange-500',
              onClick: () => router.push('/institute/tests/create')
            },
            {
              title: 'AI Question Generator',
              description: 'Generate questions using AI',
              icon: SparklesIcon,
              color: 'bg-purple-500',
              onClick: () => router.push('/institute/questions/generate')
            },
            {
              title: 'PDF Bulk Upload',
              description: 'Upload exam PDFs for AI processing',
              icon: BookOpenIcon,
              color: 'bg-blue-600',
              onClick: () => router.push('/admin/pdf-upload')
            },
            {
              title: 'AI Test Generator',
              description: 'Generate tests using AI from topics',
              icon: SparklesIcon,
              color: 'bg-purple-600',
              onClick: () => router.push('/institute/ai-test-generator')
            },
            {
              title: 'Quiz Parser',
              description: 'Parse text/paste content to create tests',
              icon: PuzzlePieceIcon,
              color: 'bg-green-600',
              onClick: () => router.push('/institute/quiz-parser')
            },
            {
              title: 'Performance Analytics',
              description: 'View detailed student performance',
              icon: ChartBarIcon,
              color: 'bg-indigo-500',
              onClick: () => router.push('/analytics')
            }
          ]
        };

      default: // student
        return {
          title: `Welcome back, ${user.firstName}!`,
          subtitle: 'Continue your learning journey',
          stats: [
            { title: 'Questions Attempted', value: stats.questionsAttempted.toLocaleString(), icon: BookOpenIcon, color: 'bg-primary-500', change: 12.3 },
            { title: 'Accuracy', value: `${stats.accuracy}%`, icon: ChartBarIcon, color: 'bg-secondary-500', change: 2.1 },
            { title: 'Current Streak', value: `${stats.streak} days`, icon: FireIcon, color: 'bg-orange-500', change: 0 },
            { title: 'Rank', value: `#${stats.rank}`, icon: TrophyIcon, color: 'bg-accent-500', change: -5.2 }
          ],
          actions: [
            {
              title: 'Daily Feed',
              description: 'Daily news & concept updates',
              icon: NewspaperIcon,
              color: 'bg-blue-500',
              onClick: () => router.push('/feed')
            },
            {
              title: 'Practice Questions',
              description: 'Practice with question bank',
              icon: BookOpenIcon,
              color: 'bg-primary-500',
              onClick: () => router.push('/practice')
            },
            {
              title: 'Mock Tests',
              description: 'Take comprehensive practice tests',
              icon: AcademicCapIcon,
              color: 'bg-secondary-500',
              onClick: () => router.push('/tests')
            },
            {
              title: 'Live Quizzes',
              description: 'Join live competitions',
              icon: FireIcon,
              color: 'bg-red-500',
              onClick: () => router.push('/live')
            },
            {
              title: 'Study Groups',
              description: 'Connect with fellow learners',
              icon: UserGroupIcon,
              color: 'bg-purple-500',
              onClick: () => router.push('/groups')
            },
            {
              title: 'AI Tutor',
              description: 'Get instant help with studies',
              icon: SparklesIcon,
              color: 'bg-indigo-500',
              onClick: () => router.push('/ai-tutor')
            },
            {
              title: 'Library',
              description: 'Access study materials',
              icon: BookOpenIcon,
              color: 'bg-green-500',
              onClick: () => router.push('/library')
            },
            {
              title: 'Mistake Book',
              description: 'Review mistakes & SRS',
              icon: BookOpenIcon,
              color: 'bg-yellow-500',
              onClick: () => router.push('/mistakes')
            },
            {
              title: 'Leaderboard',
              description: 'See your ranking',
              icon: TrophyIcon,
              color: 'bg-orange-500',
              onClick: () => router.push('/leaderboard')
            },
            {
              title: 'Analytics',
              description: 'Track your progress',
              icon: ChartBarIcon,
              color: 'bg-gray-500',
              onClick: () => router.push('/analytics')
            }
          ]
        };
    }
  };

  const dashboardContent = getDashboardContent();

  const renderDashboardContent = () => (
    <>
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-2">
          {dashboardContent.title}
        </h1>
        <p className="text-neutral-600">
          {dashboardContent.subtitle}
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {dashboardContent.stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <StatCard {...stat} />
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-lg md:text-xl font-semibold text-neutral-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {dashboardContent.actions.map((action, index) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
            >
              <QuickAction {...action} />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </>
  );

  if (isMobile) {
    return (
      <MobileLayout>
        <div className="p-4">
          {renderDashboardContent()}
        </div>
      </MobileLayout>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-gradient-primary rounded-xl flex items-center justify-center">
                <AcademicCapIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-neutral-900">AceMind AI</h1>
                <p className="text-sm text-neutral-500">{user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/profile')}
                className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                <UserIcon className="h-6 w-6" />
              </button>
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-neutral-900">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-neutral-500">{user.email}</p>
              </div>
              <button
                onClick={() => {
                  useAuthStore.getState().logout();
                  router.push('/');
                }}
                className="btn-secondary text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderDashboardContent()}
      </div>
    </div>
  );
}