'use client';

import React from 'react';
import { MainPortalLayout } from '@/components/layout/MainPortalLayout';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { LayoutDashboard, Cpu, Map, ShieldAlert, Users, Settings, History as HistoryIcon, User, Layers, ShieldCheck, Activity } from 'lucide-react';

export default function SysAdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  
  const navGroups = [
    {
      title: t('dashboard'),
      items: [
        { label: t('dashboard'), href: '/sysadmin/dashboard', icon: <LayoutDashboard /> },
      ]
    },
    {
      title: t('infrastructure'),
      items: [
        { label: t('smart_devices'), href: '/sysadmin/nodes', icon: <Cpu /> },
        { label: t('operational_zones'), href: '/sysadmin/zones', icon: <Map /> },
        { label: t('iot_monitoring_title' as any) || 'Giám sát Mạng lưới', href: '/sysadmin/iot-monitor', icon: <Activity /> },
      ]
    },
    {
      title: t('security'),
      items: [
        { label: t('access_rules'), href: '/sysadmin/access-matrix', icon: <ShieldAlert /> },
        { label: t('personnel'), href: '/sysadmin/personnel', icon: <Users /> },
        { label: t('departments'), href: '/sysadmin/departments', icon: <Layers /> },
        { label: t('access_requests' as any), href: '/sysadmin/access-requests', icon: <ShieldCheck size={18} /> },
      ]
    },
    {
      title: t('reports'),
      items: [
        { label: t('audit_logs'), href: '/sysadmin/audit', icon: <HistoryIcon /> },
        { label: t('system_settings'), href: '/sysadmin/settings', icon: <Settings /> },
      ]
    },
    {
      title: t('profile'),
      items: [
        { label: t('profile'), href: '/sysadmin/profile', icon: <User /> },
        { label: t('account_settings'), href: '/sysadmin/settings/personal', icon: <Settings /> },
      ]
    }
  ];

  return <MainPortalLayout navGroups={navGroups}>{children}</MainPortalLayout>;
}
