import { useState } from 'react';
import { useRouter } from 'next/router';
import { 
  HomeIcon, 
  BookOpenIcon, 
  ChartBarIcon, 
  UserGroupIcon,
  AcademicCapIcon,
  SparklesIcon,
  Bars3Icon,
  XMarkIcon,
  NewspaperIcon,
  PlayIcon,
  BookmarkIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  TrophyIcon,
  UserIcon,
  CogIcon,
  MagnifyingGlassIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../../store/authStore';

export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const getNavigationItems = () => {
    if (!user) return [];

    const baseItems = [
      { name: 'Dashboard', href: '/dashboard', icon: HomeIcon }
    ];

    if (user.role === 'student') {
      return [
        ...baseItems,
        { name: 'Feed', href: '/feed', icon: NewspaperIcon },
        { name: 'Practice', href: '/practice', icon: BookOpenIcon },
        { name: 'Tests', href: '/tests', icon: AcademicCapIcon },
        { name: 'Live', href: '/live', icon: PlayIcon },
        { name: 'Groups', href: '/groups', icon: UserGroupIcon },
        { name: 'AI Tutor', href: '/ai-tutor', icon: SparklesIcon },
        { name: 'Library', href: '/library', icon: DocumentTextIcon },
        { name: 'Mistakes', href: '/mistakes', icon: BookmarkIcon },
        { name: 'Leaderboard', href: '/leaderboard', icon: TrophyIcon }
      ];
    } else if (user.role === 'institute' || user.role === 'teacher' || user.role === 'INSTRUCTOR' || user.role === 'ADMIN' || user.role === 'admin') {
      return [
        ...baseItems,
        { name: 'Students', href: '/institute/students', icon: UserGroupIcon },
        { name: 'Tests', href: '/institute/tests', icon: AcademicCapIcon },
        { name: 'Questions', href: '/institute/questions', icon: BookOpenIcon },
        { name: 'PDF Upload', href: '/admin/pdf-upload', icon: DocumentTextIcon },
        { name: 'Groups', href: '/institute/groups', icon: UserGroupIcon },
        { name: 'Analytics', href: '/institute/analytics', icon: ChartBarIcon },
        { name: 'Library', href: '/institute/library', icon: DocumentTextIcon }
      ];
    } else if (user.role === 'admin' || user.role === 'ADMIN') {
      return [
        ...baseItems,
        { name: 'Super Admin', href: '/super-admin-dashboard', icon: CogIcon },
        { name: 'Users', href: '/admin/users', icon: UserGroupIcon },
        { name: 'Institutes', href: '/admin/institutes', icon: AcademicCapIcon },
        { name: 'Content', href: '/admin/content', icon: NewspaperIcon },
        { name: 'Questions', href: '/admin/questions', icon: BookOpenIcon },
        { name: 'PDF Upload', href: '/admin/pdf-upload', icon: DocumentTextIcon },
        { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon },
        { name: 'Billing', href: '/admin/billing', icon: CogIcon }
      ];
    } else if (user.role === 'SUPER_ADMIN') {
      return [
        ...baseItems,
        { name: 'Super Admin', href: '/super-admin-dashboard', icon: CogIcon },
        { name: 'Users', href: '/admin/users', icon: UserGroupIcon },
        { name: 'Institutes', href: '/admin/institutes', icon: AcademicCapIcon },
        { name: 'Content', href: '/admin/content', icon: NewspaperIcon },
        { name: 'Questions', href: '/admin/questions', icon: BookOpenIcon },
        { name: 'PDF Upload', href: '/admin/pdf-upload', icon: DocumentTextIcon },
        { name: 'Analytics', href: '/admin/analytics', icon: ChartBarIcon }
      ];
    }

    return baseItems;
  };

  const navigationItems = getNavigationItems();
console.log('Navigation Items:', navigationItems, user);
  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <nav className="bg-white shadow-sm border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-primary-600">AceMind AI</h1>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:ml-6 md:flex md:space-x-8">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = router.pathname === item.href;
                
                return (
                  <button
                    key={item.name}
                    onClick={() => router.push(item.href)}
                    className={`inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-primary-600 border-b-2 border-primary-600'
                        : 'text-neutral-500 hover:text-neutral-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="hidden md:flex items-center">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search questions, tests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-neutral-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Notifications */}
            <button className="relative p-2 text-neutral-400 hover:text-neutral-500">
              <BellIcon className="w-6 h-6" />
              <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-400 ring-2 ring-white"></span>
            </button>

            {/* User Menu */}
            <div className="hidden md:flex md:items-center md:space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-primary-600">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </span>
                </div>
                <div className="text-sm">
                  <div className="font-medium text-neutral-900">{user?.firstName} {user?.lastName}</div>
                  <div className="text-neutral-500 capitalize">{user?.role}</div>
                </div>
              </div>
              <button
                onClick={() => router.push('/profile')}
                className="p-2 text-neutral-400 hover:text-neutral-500"
              >
                <CogIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleLogout}
                className="btn-secondary text-sm"
              >
                Logout
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-md text-neutral-400 hover:text-neutral-500"
              >
                {isMenuOpen ? (
                  <XMarkIcon className="w-6 h-6" />
                ) : (
                  <Bars3Icon className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="pt-2 pb-3 space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = router.pathname === item.href;
              
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    router.push(item.href);
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center px-3 py-2 text-base font-medium transition-colors ${
                    isActive
                      ? 'text-primary-600 bg-primary-50 border-r-4 border-primary-600'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </button>
              );
            })}
            
            <div className="border-t border-neutral-200 pt-4 pb-3">
              <div className="px-3 mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                    <span className="text-lg font-medium text-primary-600">
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </span>
                  </div>
                  <div>
                    <div className="text-base font-medium text-neutral-800">
                      {user?.firstName} {user?.lastName}
                    </div>
                    <div className="text-sm text-neutral-500">{user?.email}</div>
                    <div className="text-xs text-neutral-400 capitalize">{user?.role}</div>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  router.push('/profile');
                  setIsMenuOpen(false);
                }}
                className="w-full flex items-center px-3 py-2 text-base font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
              >
                <UserIcon className="w-5 h-5 mr-3" />
                Profile & Settings
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-3 py-2 text-base font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}