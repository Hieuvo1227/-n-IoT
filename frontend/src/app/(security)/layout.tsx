'use client';

import React from 'react';
import { MainPortalLayout } from '@/components/layout/MainPortalLayout';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { LayoutDashboard, Radio, AlertTriangle, User, Settings, ClipboardList, Activity } from 'lucide-react';

export default function SecurityLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();

  const navGroups = [
    {
      title: t('security'),
      items: [
        { label: t('live_monitor'), href: '/security/live-monitor', icon: <Radio /> },
        { label: t('alerts'), href: '/security/alerts', icon: <AlertTriangle /> },
        { label: 'Bàn giao ca', href: '/security/shifts', icon: <ClipboardList /> },
        { label: t('anomaly_heatmap' as any), href: '/security/heatmap', icon: <Activity /> },
      ]
    },
    {
      title: t('dashboard'),
      items: [
        { label: t('dashboard'), href: '/security/live-monitor', icon: <LayoutDashboard /> },
      ]
    },
    {
      title: t('profile'),
      items: [
        { label: t('profile'), href: '/security/profile', icon: <User /> },
        { label: t('settings'), href: '/security/settings/personal', icon: <Settings /> },
      ]
    }
  ];

  return <MainPortalLayout navGroups={navGroups}>{children}</MainPortalLayout>;
}
