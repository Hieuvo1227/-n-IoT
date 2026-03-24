'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/modules/auth/AuthContext';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import {
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Settings,
  ChevronDown,
  HelpCircle,
  ExternalLink,
  Bell,
  Send
} from 'lucide-react';
import { SendNotificationModal } from './SendNotificationModal';

const getRoleString = (role: any): string => {
  if (!role) return '';
  return typeof role === 'object' ? role.role_name : String(role);
};

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

interface UnifiedSidebarProps {
  groups: NavGroup[];
}

export const UnifiedSidebar: React.FC<UnifiedSidebarProps> = ({ groups }) => {
  const { user, loading, logout } = useAuth();
  const { t } = useTranslation();
  const pathname = usePathname();
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);

  const isSysAdminPortal = pathname.startsWith('/sysadmin');
  const isHrPortal = pathname.startsWith('/hr');
  const isSecurityPortal = pathname.startsWith('/security');

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const getPortalColor = () => {
    const roleStr = getRoleString(user?.role);
    if (roleStr === 'SUPER_ADMIN') {
        if (isHrPortal) return 'var(--role-hr)';
        if (isSecurityPortal) return 'var(--role-security)';
        return 'var(--role-admin)';
    }
    switch (roleStr) {
      case 'HR': return 'var(--role-hr)';
      case 'SECURITY': return 'var(--role-security)';
      default: return 'var(--role-user)';
    }
  };

  const portalColor = getPortalColor();

  return (
    <aside className="w-64 bg-white border-r border-[#E1E8ED] h-screen flex flex-col sticky top-0 overflow-hidden shrink-0 group/sidebar">
      {/* Role Color Accent Bar (Left Corner) */}
      <div className="absolute left-0 top-0 w-1 h-20" style={{ backgroundColor: portalColor }} />

      {/* Brand area simplified for Bizfly style */}
      <div className="h-16 px-6 flex items-center mb-2">
         <div className="flex flex-col">
            <span className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest">
                {loading ? (
                  <div className="h-3 w-20 bg-gray-100 animate-pulse rounded-sm"></div>
                ) : (
                  (() => {
                    const roleStr = getRoleString(user?.role);
                    if (roleStr === 'SUPER_ADMIN') {
                        return isHrPortal ? t('hr_role' as any) : isSecurityPortal ? t('security_role' as any) : t('super_admin_role' as any);
                    }
                    return roleStr ? t((roleStr.toLowerCase() + '_role') as any) : t('guest' as any);
                  })()
                )}
            </span>
            <span className="text-xl font-bold font-sans tracking-tight leading-none italic uppercase text-[#262626] mt-0.5">
              {t('dashboard' as any)}
            </span>
          </div>
      </div>



      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-2 space-y-6 pb-8 scrollbar-hide">
        {groups.map((group, gIndex) => (
          <div key={gIndex} className="space-y-1">
            <h3 className="px-4 text-[9px] font-bold font-sans text-gray-400 uppercase tracking-[0.15em] mb-2">{group.title}</h3>
            <div className="space-y-0.5">
              {group.items.map((item, iIndex) => {
                const isActive = pathname === item.href;
                return (
                  <Link 
                    key={iIndex}
                    href={item.href}
                    className={`flex items-center space-x-3 px-4 py-2.5 rounded-none transition-all duration-150 group/item ${
                      isActive 
                        ? 'bg-[#F0F4FF] text-[#0066ff] border-l-2 border-[#0066ff]' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-blue-500'
                    }`}
                  >
                    <div className={`${isActive ? 'text-[#0066ff]' : 'text-gray-400 group-hover/item:text-blue-500'} transition-colors`}>
                      {React.cloneElement(item.icon as React.ReactElement, { size: 18 })}
                    </div>
                    <span className="flex-1 text-[13px] font-medium tracking-tight">{item.label}</span>
                    {isActive && <div className="w-1 h-1 bg-blue-500 rounded-full" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Secondary Actions (Notifications) */}
      {(() => {
          const roleStr = getRoleString(user?.role);
          return (roleStr === 'SUPER_ADMIN' || roleStr === 'HR') && (
            <div className="px-4 py-2">
               <button 
                onClick={() => setIsNotificationModalOpen(true)}
                className="w-full h-10 flex items-center space-x-3 px-4 py-2 text-blue-600 bg-blue-50 border border-blue-100 hover:bg-blue-100 transition-all rounded-none"
              >
                <Send size={16} />
                <span className="text-[11px] font-bold uppercase tracking-widest">Gửi thông báo</span>
              </button>
            </div>
          );
      })()}

      {/* Logout Action */}
      <div className="p-4 border-t border-[#E1E8ED] bg-gray-50/50">
        <button 
          onClick={handleLogout}
          className="w-full h-10 flex items-center justify-center space-x-2 text-gray-500 hover:text-red-500 transition-all font-bold uppercase text-[9px] tracking-widest"
        >
          <LogOut size={14} />
          <span>{t('exit_system')}</span>
        </button>
      </div>

      <SendNotificationModal 
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
      />
    </aside>
  );
};
