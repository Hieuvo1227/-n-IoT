import { Users, MonitorSmartphone, LayoutDashboard, FileText } from 'lucide-react';
import BaseSidebar from './shared/BaseSidebar';

const adminNavItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Quản lý User', href: '/admin/users', icon: Users },
  { name: 'Cấu hình Cửa', href: '/admin/devices', icon: MonitorSmartphone },
  { name: 'Báo cáo Hệ thống', href: '/admin/reports', icon: FileText },
];

export default function AdminSidebar() {
  return <BaseSidebar title="SAMS Admin" navItems={adminNavItems} />;
}
