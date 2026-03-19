'use client';

import React from 'react';
import { MainPortalLayout } from '@/components/layout/MainPortalLayout';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { LayoutDashboard, Users, ShieldCheck, FileSpreadsheet, User, Settings, CreditCard } from 'lucide-react';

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
        { label: t('reports'), href: '/hr/reports', icon: <FileSpreadsheet /> },
        { label: 'Quản lý thẻ RFID', href: '/hr/rfid-management', icon: <CreditCard /> },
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
