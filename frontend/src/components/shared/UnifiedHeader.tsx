'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Globe, ChevronDown, Plus, HelpCircle, LayoutGrid, User, Edit2, Shield, Check } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { NotificationDropdown } from './NotificationDropdown';
import { HelpModal } from './HelpModal';
import { HeaderSearch } from './HeaderSearch';

const getRoleString = (role: any): string => {
  if (!role) return '';
  return typeof role === 'object' ? role.role_name : String(role);
};

const getPortalPrefix = (role?: any): string => {
  const roleStr = getRoleString(role);
  switch (roleStr) {
    case 'SUPER_ADMIN': return '/sysadmin';
    case 'HR': return '/hr';
    case 'SECURITY': return '/security';
    case 'USER': return '/user';
    default: return '/';
  }
};

export const UnifiedHeader: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const [isHelpOpen, setIsHelpOpen] = React.useState(false);
  const pathname = usePathname();
  const portalPrefix = getPortalPrefix(user?.role);

  const isSysAdminPortal = pathname.startsWith('/sysadmin');
  const isHrPortal = pathname.startsWith('/hr');
  const isSecurityPortal = pathname.startsWith('/security');

  const getPortalColor = () => {
    const roleStr = getRoleString(user?.role);
    switch (roleStr) {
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
        <Link 
          href={user?.role ? `/${user.role.toLowerCase()}/dashboard` : '/'}
          className="flex items-center space-x-2 group/logo"
        >
          <div className="w-10 h-10 rounded-none flex items-center justify-center transition-transform group-hover/logo:scale-105">
             <Image src="/pictures/logo1.png" alt="SAMS Logo" width={40} height={40} className="object-contain" style={{ width: 'auto', height: 'auto' }} priority />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold font-sans tracking-tight leading-none italic uppercase transition-colors group-hover/logo:text-[#4680FF]">
              SAMS
            </h1>
            <div className="flex items-center space-x-1 mt-0.5">
               <div className="w-1.5 h-1.5" style={{ backgroundColor: portalColor }} />
               <span className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest leading-none">
                  {loading ? (
                    <div className="h-3 w-20 bg-gray-200 animate-pulse rounded-sm"></div>
                  ) : (
                    (() => {
                      const roleStr = getRoleString(user?.role);
                      if (roleStr === 'SUPER_ADMIN') {
                        return isHrPortal ? t('hr_personnel_title' as any) : isSecurityPortal ? t('security_guard_title' as any) : t('super_admin_role' as any);
                      }
                      return roleStr ? t((roleStr.toLowerCase() + '_role') as any) : t('guest' as any);
                    })()
                  )}
                </span>
            </div>
          </div>
        </Link>

        <HeaderSearch role={user?.role || 'USER'} portalPrefix={portalPrefix} />
      </div>

      {/* Right section: Selectors & Actions */}
      <div className="flex items-center space-x-6">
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
          {getRoleString(user?.role) === 'SUPER_ADMIN' && (
            <div className="relative group">
              <button className="h-9 px-4 bg-[#F0F4FF] border border-[#4680FF]/10 text-[#4680FF] hover:bg-[#4680FF] hover:text-white rounded-none text-[10px] font-bold font-sans uppercase tracking-widest flex items-center space-x-2 transition-all">
                <LayoutGrid size={14} />
                <span>{t('switch_portal' as any)}</span>
                <ChevronDown size={12} />
              </button>
              
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E1E8ED] shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 p-2">
                <div className="text-[9px] font-bold font-sans text-gray-400 uppercase tracking-[0.2em] px-3 py-2 border-b border-gray-50 mb-1">
                  {t('authorized_portals' as any)}
                </div>
                <Link href="/sysadmin/dashboard" className={`flex items-center justify-between p-3 transition-colors group/item ${isSysAdminPortal ? 'bg-[#F0F4FF] border-l-2 border-[#4680FF]' : 'hover:bg-[#F8F9FA]'}`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 flex items-center justify-center ${isSysAdminPortal ? 'bg-white text-[#4680FF] shadow-sm' : 'bg-red-50 text-[#4680FF]'}`}>
                      <LayoutGrid size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">{t('super_admin_title' as any)}</div>
                      <div className="text-[9px] font-bold text-gray-400 uppercase">{t('infrastructure_control' as any)}</div>
                    </div>
                  </div>
                  {isSysAdminPortal && <Check size={12} className="text-[#4680FF]" />}
                </Link>
                <Link href="/hr/dashboard" className={`flex items-center justify-between p-3 transition-colors group/item ${isHrPortal ? 'bg-[#F0F4FF] border-l-2 border-[#4680FF]' : 'hover:bg-[#F8F9FA]'}`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 flex items-center justify-center ${isHrPortal ? 'bg-white text-blue-500 shadow-sm' : 'bg-blue-50 text-blue-500'}`}>
                      <Plus size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">{t('hr_personnel_title' as any)}</div>
                      <div className="text-[9px] font-bold text-gray-400 uppercase">{t('employee_management' as any)}</div>
                    </div>
                  </div>
                  {isHrPortal && <Check size={12} className="text-[#4680FF]" />}
                </Link>
                <Link href="/security/live-monitor" className={`flex items-center justify-between p-3 transition-colors group/item ${isSecurityPortal ? 'bg-[#F0F4FF] border-l-2 border-[#4680FF]' : 'hover:bg-[#F8F9FA]'}`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 flex items-center justify-center ${isSecurityPortal ? 'bg-white text-amber-500 shadow-sm' : 'bg-amber-50 text-amber-500'}`}>
                      <Search size={16} />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold font-sans uppercase tracking-tight text-[#262626]">{t('security_guard_title' as any)}</div>
                      <div className="text-[9px] font-bold text-gray-400 uppercase">{t('live_monitoring' as any)}</div>
                    </div>
                  </div>
                  {isSecurityPortal && <Check size={12} className="text-[#4680FF]" />}
                </Link>
              </div>
            </div>
          )}

          <NotificationDropdown />
          
          <button 
            onClick={() => setIsHelpOpen(true)}
            className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
          >
            <HelpCircle size={20} />
          </button>

          {/* User Menu Dropdown (FB/IG Style) */}
          <div className="relative group">
            <div className="flex items-center space-x-2 cursor-pointer p-1 pr-2 hover:bg-gray-50 transition-all group/user border border-transparent hover:border-gray-100">
               <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-white font-bold font-sans text-xs shadow-md transition-transform group-hover/user:scale-105" style={{ backgroundColor: portalColor }}>
                 {user?.avatar_url ? (
                   <img 
                     src={user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}`} 
                     alt="Avatar" 
                     className="w-full h-full object-cover"
                   />
                 ) : (
                   user?.full_name?.charAt(0) || 'U'
                 )}
               </div>
               <ChevronDown size={12} className="text-gray-400 group-hover/user:text-[#4680FF] transition-colors" />
            </div>

            {/* Dropdown Menu */}
            <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E1E8ED] shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden">
               {/* User Info Section */}
               <div className="p-4 bg-[#F8F9FA]/50 border-b border-[#E1E8ED]">
                  <div className="flex items-center space-x-3">
                     <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center text-white font-bold font-sans text-sm shadow-inner" style={{ backgroundColor: portalColor }}>
                        {user?.avatar_url ? (
                          <img 
                            src={user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}`} 
                            alt="Avatar" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          user?.full_name?.charAt(0) || 'U'
                        )}
                     </div>
                     <div className="flex flex-col">
                        <span className="text-xs font-bold font-sans text-[#262626] uppercase tracking-tight">
                          {loading ? <div className="h-3 w-24 bg-gray-200 animate-pulse rounded-sm" /> : (user?.full_name || t('guardian' as any))}
                        </span>
                        <span className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">
                          {loading ? (
                            <div className="h-2 w-16 bg-gray-100 animate-pulse rounded-sm mt-1" />
                          ) : (
                            (() => {
                                const roleStr = getRoleString(user?.role);
                                return <>{roleStr ? t((roleStr.toLowerCase() + '_role') as any) : t('guest' as any)} {t('portal_env' as any)}</>;
                              })()
                          )}
                        </span>
                     </div>
                  </div>
               </div>

               {/* Quick Actions */}
               <div className="p-1">
                  <Link href={`${portalPrefix}/profile`} className="flex items-center space-x-3 p-3 hover:bg-[#F0F4FF] text-[#8C8C8C] hover:text-[#4680FF] transition-all group/item">
                     <User size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{t('view_profile' as any)}</span>
                  </Link>
                  <Link href={`${portalPrefix}/settings/personal`} className="flex items-center space-x-3 p-3 hover:bg-[#F0F4FF] text-[#8C8C8C] hover:text-[#4680FF] transition-all group/item">
                     <Edit2 size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{t('edit_identity' as any)}</span>
                  </Link>
                  <div className="h-[1px] bg-gray-50 my-1" />
                  <button 
                    onClick={() => logout()}
                    className="w-full flex items-center space-x-3 p-3 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all group/item"
                  >
                     <Shield size={16} />
                     <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{t('sign_out_securely' as any)}</span>
                   </button>
               </div>
            </div>
          </div>
        </div>
      </div>
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </header>
  );
};
