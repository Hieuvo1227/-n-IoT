'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Globe, ChevronDown, Plus, HelpCircle, LayoutGrid, User, Edit2, Shield } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { NotificationDropdown } from './NotificationDropdown';

export const UnifiedHeader: React.FC = () => {
  const { user } = useAuth();
  const { language, setLanguage, t } = useTranslation();

  const getPortalColor = () => {
    switch (user?.role) {
      case 'SUPER_ADMIN': return 'var(--role-admin)';
      case 'HR': return 'var(--role-hr)';
      case 'SECURITY': return 'var(--role-security)';
      default: return 'var(--role-user)';
    }
  };

  const portalColor = getPortalColor();

  return (
    <header className="h-16 bg-white border-b border-[#E1E8ED] sticky top-0 z-40 flex items-center justify-between px-4 shadow-sm">
      {/* Left section: Logo & Search */}
      <div className="flex items-center space-x-8 flex-1">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-none flex items-center justify-center text-white shadow-lg" style={{ backgroundColor: portalColor }}>
             <LayoutGrid size={18} />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold font-sans tracking-tight leading-none italic uppercase">
              SAMS
            </h1>
            <div className="flex items-center space-x-1 mt-0.5">
               <div className="w-1.5 h-1.5" style={{ backgroundColor: portalColor }} />
               <span className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest leading-none">
                 {t(user?.role.toLowerCase() as any)}
               </span>
            </div>
          </div>
        </div>

        <div className="relative max-w-sm w-full hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder={t('search_service')}
            className="w-full h-9 pl-10 pr-4 bg-[#F5F8FA] border-[#E1E8ED] focus:bg-white focus:border-blue-500 rounded-none text-sm transition-all outline-none border"
          />
        </div>
      </div>

      {/* Right section: Selectors & Actions */}
      <div className="flex items-center space-x-6">
        {/* Project Selector */}


        {/* Region Selector */}


        {/* Language Switcher */}
        <button 
          onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
          className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-none transition-colors group"
        >
          <Globe size={18} className="text-gray-400 group-hover:text-blue-500" />
          <span className="text-xs font-bold font-sans text-gray-700 uppercase">{language}</span>
          <ChevronDown size={12} className="text-gray-400" />
        </button>

        <div className="h-6 w-[1px] bg-[#E1E8ED]" />

        {/* Actions */}
        <div className="flex items-center space-x-3">
          {/* Portal Switcher - RESTRICTED TO SUPER_ADMIN */}
          {user?.role === 'SUPER_ADMIN' && (
            <div className="relative group">
              <button className="h-9 px-4 bg-[#F0F4FF] border border-[#4680FF]/10 text-[#4680FF] hover:bg-[#4680FF] hover:text-white rounded-none text-[10px] font-bold font-sans uppercase tracking-widest flex items-center space-x-2 transition-all">
                <LayoutGrid size={14} />
                <span>{t('switch_portal' as any)}</span>
                <ChevronDown size={12} />
              </button>
              
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E1E8ED] shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 p-2">
                <div className="text-[9px] font-bold font-sans text-gray-400 uppercase tracking-[0.2em] px-3 py-2 border-b border-gray-50 mb-1">
                  Authorized Portals
                </div>
                <Link href="/sysadmin/dashboard" className="flex items-center space-x-3 p-3 hover:bg-[#F8F9FA] transition-colors group/item">
                  <div className="w-8 h-8 bg-red-50 text-[#4680FF] flex items-center justify-center">
                    <LayoutGrid size={16} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">Super Admin</div>
                    <div className="text-[9px] font-bold text-gray-400 uppercase">Infrastructure Control</div>
                  </div>
                </Link>
                <Link href="/hr/dashboard" className="flex items-center space-x-3 p-3 hover:bg-[#F8F9FA] transition-colors group/item">
                  <div className="w-8 h-8 bg-blue-50 text-blue-500 flex items-center justify-center">
                    <Plus size={16} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">HR Personnel</div>
                    <div className="text-[9px] font-bold text-gray-400 uppercase">Employee Management</div>
                  </div>
                </Link>
                <Link href="/security/live-monitor" className="flex items-center space-x-3 p-3 hover:bg-[#F8F9FA] transition-colors group/item">
                  <div className="w-8 h-8 bg-amber-50 text-amber-500 flex items-center justify-center">
                    <Search size={16} />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">Security Guard</div>
                    <div className="text-[9px] font-bold text-gray-400 uppercase">Live Monitoring</div>
                  </div>
                </Link>
              </div>
            </div>
          )}



          <NotificationDropdown />
          
          <button className="p-2 text-gray-400 hover:text-blue-500 transition-colors">
            <HelpCircle size={20} />
          </button>

          {/* User Menu Dropdown (FB/IG Style) */}
          <div className="relative group">
            <div className="flex items-center space-x-2 cursor-pointer p-1 pr-2 hover:bg-gray-50 transition-all group/user border border-transparent hover:border-gray-100">
               <div className="w-8 h-8 flex items-center justify-center text-white font-bold font-sans text-xs shadow-md transition-transform group-hover/user:scale-105" style={{ backgroundColor: portalColor }}>
                 {user?.full_name?.charAt(0) || 'U'}
               </div>
               <ChevronDown size={12} className="text-gray-400 group-hover/user:text-[#4680FF] transition-colors" />
            </div>

            {/* Dropdown Menu */}
            <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E1E8ED] shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden">
               {/* User Info Section */}
               <div className="p-4 bg-[#F8F9FA]/50 border-b border-[#E1E8ED]">
                  <div className="flex items-center space-x-3">
                     <div className="w-10 h-10 flex items-center justify-center text-white font-bold font-sans text-sm shadow-inner" style={{ backgroundColor: portalColor }}>
                        {user?.full_name?.charAt(0) || 'U'}
                     </div>
                     <div className="flex flex-col">
                        <span className="text-xs font-bold font-sans text-[#262626] uppercase tracking-tight">{user?.full_name || 'Guardian'}</span>
                        <span className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">{user?.role} Portal</span>
                     </div>
                  </div>
               </div>

               {/* Quick Actions */}
               <div className="p-1">
                  <Link href={`/${user?.role.toLowerCase()}/profile`} className="flex items-center space-x-3 p-3 hover:bg-[#F0F4FF] text-[#8C8C8C] hover:text-[#4680FF] transition-all group/item">
                     <User size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{t('view_profile' as any)}</span>
                  </Link>
                  <Link href={`/${user?.role.toLowerCase()}/settings/personal`} className="flex items-center space-x-3 p-3 hover:bg-[#F0F4FF] text-[#8C8C8C] hover:text-[#4680FF] transition-all group/item">
                     <Edit2 size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{t('edit_identity' as any)}</span>
                  </Link>
                  <div className="h-[1px] bg-gray-50 my-1" />
                  <button className="w-full flex items-center space-x-3 p-3 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all group/item">
                     <Shield size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">Sign Out Securely</span>
                  </button>
               </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
