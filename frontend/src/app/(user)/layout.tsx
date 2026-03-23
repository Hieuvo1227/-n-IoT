'use client';

import React from 'react';
import { MainPortalLayout } from '@/components/layout/MainPortalLayout';
import { LayoutDashboard, Key, History, User, Settings } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { t } = useTranslation();
  
  const dashboardMap: Record<string, string> = {
    'SUPER_ADMIN': '/sysadmin/dashboard',
    'HR': '/hr/dashboard',
    'SECURITY': '/security/live-monitor',
    'USER': '/user/dashboard'
  };
  
  const dashboardHref = user ? dashboardMap[user.role] : '/user/dashboard';

  const navGroups = [
    {
      title: t('security'),
      items: [
        { label: t('dashboard'), href: dashboardHref, icon: <LayoutDashboard /> },
        { label: t('profile'), href: '/user/profile', icon: <User /> },
        { label: t('settings'), href: '/user/settings', icon: <Settings /> },
        { label: t('token' as any), href: '/user/credential', icon: <Key /> },
        { label: t('access_requests' as any), href: '/user/access-requests', icon: <ShieldCheck /> },
      ]
    },
    {
      title: t('reports'),
      items: [
        { label: t('audit_logs'), href: '/user/history', icon: <History /> },
      ]
    }
  ];

  return <MainPortalLayout navGroups={navGroups}>{children}</MainPortalLayout>;
}
