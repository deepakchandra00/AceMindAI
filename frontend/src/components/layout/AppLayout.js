import { useState } from 'react';
import { useRouter } from 'next/router';
import Navbar from '../common/Navbar';
import Sidebar from './Sidebar';
import useAuthStore from '../../store/authStore';

export default function AppLayout({ children }) {
  const router = useRouter();
  const { user } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Public pages that don't need layout
  const publicPages = ['/', '/auth/login', '/auth/register', '/about', '/pricing', '/contact'];
  const isPublicPage = publicPages.includes(router.pathname);

  if (isPublicPage || !user) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* <Navbar /> */}
      
      <div className="flex">
        {/* Sidebar */}
        <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
        
        {/* Main Content */}
        <main className="flex-1 lg:ml-64">
          <div className="px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}