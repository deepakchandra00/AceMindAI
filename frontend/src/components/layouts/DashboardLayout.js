import { useState } from 'react';
import { useRouter } from 'next/router';
import useAuthStore from '../../store/authStore';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: '🏠', roles: ['admin', 'institute', 'student'] },
    
    // Admin Navigation
    { name: 'Users', href: '/admin/users', icon: '👥', roles: ['admin'] },
    { name: 'Institutes', href: '/admin/institutes', icon: '🏢', roles: ['admin'] },
    { name: 'Content', href: '/admin/content', icon: '📝', roles: ['admin'] },
    { name: 'Analytics', href: '/admin/analytics', icon: '📊', roles: ['admin'] },
    
    // Institute Navigation
    { name: 'Students', href: '/institute/students', icon: '👨🎓', roles: ['institute'] },
    { name: 'Tests', href: '/institute/tests', icon: '📋', roles: ['institute'] },
    { name: 'AI Content', href: '/institute/ai-content', icon: '🤖', roles: ['institute'] },
    { name: 'AI Test Builder', href: '/institute/ai-test-builder', icon: '🔧', roles: ['institute'] },
    
    // Student Navigation
    { name: 'Practice', href: '/practice', icon: '📚', roles: ['student'] },
    { name: 'Tests', href: '/tests', icon: '✏️', roles: ['student'] },
    { name: 'Results', href: '/results', icon: '📈', roles: ['student'] },
  ];

  const filteredNavigation = navigation.filter(item => 
    item.roles.includes(user?.role)
  );

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-40 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="relative flex w-full max-w-xs flex-1 flex-col bg-white">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              type="button"
              className="ml-1 flex h-10 w-10 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sr-only">Close sidebar</span>
              ✕
            </button>
          </div>
          <SidebarContent navigation={filteredNavigation} user={user} onLogout={handleLogout} />
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex min-h-0 flex-1 flex-col bg-white border-r border-gray-200">
          <SidebarContent navigation={filteredNavigation} user={user} onLogout={handleLogout} />
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <span className="sr-only">Open sidebar</span>
              ☰
            </button>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {user?.firstName} {user?.lastName}
              </span>
              {user?.role === 'institute' && user?.instituteName && (
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {user.instituteName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Page content */}
        <main>
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ navigation, user, onLogout }) {
  const router = useRouter();

  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto pt-5 pb-4">
        <div className="flex flex-shrink-0 items-center px-4">
          <h1 className="text-xl font-bold text-blue-600">AceMind AI</h1>
        </div>
        <nav className="mt-5 flex-1 space-y-1 px-2">
          {navigation.map((item) => {
            const isActive = router.pathname === item.href;
            return (
              <button
                key={item.name}
                onClick={() => router.push(item.href)}
                className={`group flex w-full items-center rounded-md px-2 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-blue-100 text-blue-900'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="mr-3">{item.icon}</span>
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>
      
      <div className="flex flex-shrink-0 border-t border-gray-200 p-4">
        <div className="group block w-full flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
            <button
              onClick={onLogout}
              className="text-gray-400 hover:text-gray-600"
              title="Logout"
            >
              🚪
            </button>
          </div>
        </div>
      </div>
    </>
  );
}