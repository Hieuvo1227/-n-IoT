"use client";
import { Users, MonitorSmartphone, LayoutDashboard, FileText, ShieldCheck } from 'lucide-react';
import BaseSidebar from './shared/BaseSidebar';

const adminNavItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Nhân sự', href: '/admin/users', icon: Users },
  { name: 'Thiết bị & Khu vực', href: '/admin/devices', icon: MonitorSmartphone },
  { name: 'Quy tắc Truy cập', href: '/admin/access-rules', icon: ShieldCheck },
  { name: 'Báo cáo', href: '/admin/reports', icon: FileText },
];

export default function AdminSidebar() {
  return <BaseSidebar title="SAMS Admin" navItems={adminNavItems} />;
}
