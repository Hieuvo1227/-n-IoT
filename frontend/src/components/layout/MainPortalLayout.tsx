'use client';

import React from 'react';
import { UnifiedSidebar } from '../shared/UnifiedSidebar';
import { UnifiedHeader } from '../shared/UnifiedHeader';
import { NavGroup } from '../shared/UnifiedSidebar';

interface MainPortalLayoutProps {
  children: React.ReactNode;
  navGroups: NavGroup[];
}

export const MainPortalLayout: React.FC<MainPortalLayoutProps> = ({ children, navGroups }) => {
  return (
    <div className="min-h-screen bg-[#F5F8FA] flex text-[#262626] font-sans">
      {/* Sidebar */}
      <UnifiedSidebar groups={navGroups} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <UnifiedHeader />
        
        <main className="flex-1 overflow-y-auto overflow-x-hidden pt-6 pb-12 px-6 lg:px-8">
          <div className="max-w-[1800px] mx-auto animate-in fade-in slide-in-from-bottom-2 duration-500">
            {children}
          </div>
          
          <footer className="mt-16 py-8 text-center border-t border-[#E1E8ED]">
            <p className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-[0.3em]">
              SAMS • Professional Access Management • 2026
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};
