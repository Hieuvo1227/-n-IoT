'use client';

import React from 'react';
import { MainPortalLayout } from '@/components/layout/MainPortalLayout';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { LayoutDashboard, Users, ShieldCheck, FileSpreadsheet, User, Settings, CreditCard, Layers, Clock, Activity } from 'lucide-react';

export default function HRLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();

  const navGroups = [
    {
      title: t('personnel'),
      items: [
        { label: t('dashboard'), href: '/hr/dashboard', icon: <LayoutDashboard /> },
        { label: t('users'), href: '/hr/users', icon: <Users /> },
      ]
    },
    {
      title: t('infrastructure'),
      items: [
        { label: t('access_rules'), href: '/hr/rules', icon: <ShieldCheck /> },
        { label: t('access_profiles' as any), href: '/hr/profiles', icon: <Layers /> },
        { label: t('time_attendance' as any), href: '/hr/attendance', icon: <Clock /> },
        { label: t('anomaly_heatmap' as any), href: '/hr/reports/heatmap', icon: <Activity /> },
        { label: t('reports'), href: '/hr/reports', icon: <FileSpreadsheet /> },
        { label: t('rfid_management' as any), href: '/hr/rfid-management', icon: <CreditCard /> },
      ]
    },
    {
      title: t('profile'),
      items: [
        { label: t('profile'), href: '/hr/profile', icon: <User /> },
        { label: t('settings'), href: '/hr/settings/personal', icon: <Settings /> },
      ]
    }
  ];

  return <MainPortalLayout navGroups={navGroups}>{children}</MainPortalLayout>;
}
