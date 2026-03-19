"use client";
import { Activity, ShieldAlert } from 'lucide-react';
import BaseSidebar from './shared/BaseSidebar';

const guardNavItems = [
  { name: 'Live Monitor', href: '/security/live-monitor', icon: Activity },
  { name: 'Cảnh báo An ninh', href: '/security/alerts', icon: ShieldAlert },
];

export default function GuardSidebar() {
  return <BaseSidebar title="SAMS Guard" navItems={guardNavItems} />;
}
