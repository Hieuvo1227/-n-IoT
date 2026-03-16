"use client";

import { Bell, LogOut, Search, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useRouter } from 'next/navigation';

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0">
      <div className="flex-1 flex items-center">
        <div className="hidden md:flex items-center text-sm text-gray-500">
          <span className="font-medium text-gray-900 mr-2">Trạng thái:</span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            Hệ thống Hoạt động
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <button className="p-2 rounded-full text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none transition-all">
          <span className="sr-only">View notifications</span>
          <Bell className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="h-8 w-[1px] bg-gray-200 mx-2" />

        <div className="flex items-center">
          <div className="flex flex-col items-end mr-3">
            <span className="text-sm font-semibold text-gray-900">{user?.full_name || 'Khách'}</span>
            <span className="text-xs text-gray-500 uppercase tracking-tighter">{user?.role || 'Guest'}</span>
          </div>
          
          <div className="group relative">
            <button className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm hover:ring-4 hover:ring-blue-100 transition-all overflow-hidden">
               {user?.full_name?.charAt(0) || 'U'}
            </button>
            
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 py-1">
              <button 
                onClick={handleLogout}
                className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
