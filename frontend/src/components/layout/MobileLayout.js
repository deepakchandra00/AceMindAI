import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  BookOpenIcon,
  ChartBarIcon,
  UserIcon,
  UserGroupIcon,
  AcademicCapIcon,
  SparklesIcon,
  Bars3Icon,
  XMarkIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import { useRouter } from 'next/router';
import useAuthStore from '../../store/authStore';

const MobileLayout = ({ children }) => {
  const router = useRouter();
  const { user } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const getNavigationItems = () => {
    const baseItems = [
      { name: 'Home', href: '/dashboard', icon: HomeIcon },
      { name: 'Feed', href: '/daily-feed', icon: BookOpenIcon }
    ];

    if (user?.role === 'student') {
      return [
        ...baseItems,
        { name: 'AI Prep', href: '/personalized-prep', icon: SparklesIcon },
        { name: 'Rank', href: '/leaderboard', icon: TrophyIcon }
      ];
    } else if (user?.role === 'institute') {
      return [
        ...baseItems,
        { name: 'Students', href: '/institute/students', icon: UserGroupIcon },
        { name: 'Tests', href: '/institute/group-tests', icon: AcademicCapIcon }
      ];
    } else {
      return [
        ...baseItems,
        { name: 'Institutes', href: '/admin/institutes', icon: AcademicCapIcon },
        { name: 'Content', href: '/admin/content', icon: SparklesIcon }
      ];
    }
  };

  const navigationItems = getNavigationItems();

  const isActive = (href) => router.pathname === href;

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col safe-top safe-bottom">
      {/* Mobile Header */}
      <header className="bg-white border-b border-neutral-200">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsMenuOpen(true)}
              className="p-2 rounded-xl hover:bg-neutral-100 transition-colors"
            >
              <Bars3Icon className="w-6 h-6 text-neutral-700" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900">AceMind AI</h1>
              <p className="text-xs text-neutral-500">Welcome, {user?.firstName}</p>
            </div>
          </div>
          
          <button className="relative p-2 rounded-xl hover:bg-neutral-100 transition-colors">
            <BellIcon className="w-6 h-6 text-neutral-700" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="bg-white border-t border-neutral-200">
        <div className="flex items-center justify-around py-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            
            return (
              <button
                key={item.name}
                onClick={() => router.push(item.href)}
                className={`flex flex-col items-center justify-center p-2 min-w-[60px] transition-colors ${
                  active ? 'text-primary-600' : 'text-neutral-500'
                }`}
              >
                <Icon className="w-6 h-6 mb-1" />
                <span className="text-xs font-medium">{item.name}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-out Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="fixed left-0 top-0 bottom-0 w-80 bg-white z-50 shadow-xl"
            >
              <div className="p-4 border-b border-neutral-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Menu</h2>
                  <button
                    onClick={() => setIsMenuOpen(false)}
                    className="p-2 rounded-xl hover:bg-neutral-100"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
              </div>
              
              <div className="p-4 space-y-2">
                {navigationItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        router.push(item.href);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-colors ${
                        active 
                          ? 'bg-primary-50 text-primary-700' 
                          : 'text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileLayout;