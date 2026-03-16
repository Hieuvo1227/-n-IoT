"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, Menu, LucideIcon } from 'lucide-react';
import { useState } from 'react';

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

interface BaseSidebarProps {
  title: string;
  navItems: NavItem[];
}

export default function BaseSidebar({ title, navItems }: BaseSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-xl shadow-lg border border-gray-100 text-gray-700 hover:text-blue-600 focus:outline-none transition-all active:scale-90"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-100 transform transition-transform duration-300 ease-out md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="flex items-center px-6 h-16 border-b border-gray-50 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 mr-3 flex items-center justify-center text-white font-bold shadow-blue-200 shadow-lg">
              S
            </div>
            <h1 className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600">
              {title}
            </h1>
          </div>

          <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-200 group ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 shadow-sm'
                      : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon
                    className={`mr-3 h-5 w-5 flex-shrink-0 transition-colors ${
                      isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'
                    }`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          
          <div className="p-6 border-t border-gray-50 shrink-0">
             <div className="bg-blue-600 rounded-2xl p-4 text-white shadow-blue-200 shadow-xl">
                <p className="text-xs font-medium opacity-80 uppercase tracking-widest mb-1">Hệ thống</p>
                <p className="text-sm font-bold">Smart Access 2026</p>
             </div>
          </div>
        </div>
      </aside>
    </>
  );
}
