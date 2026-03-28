'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, LayoutDashboard, Users, MapPin, ShieldAlert, LogOut,
  Settings, Shield, Cpu, ClipboardList, FileSearch, Zap, X,
  ChevronRight, User, AlarmClock, Loader2, Building2, Key
} from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useToast } from '@/components/shared/Toast';
import apiClient from '@/lib/api-client';
import { useDebounce } from '@/hooks';

// ─── Types ────────────────────────────────────────────

interface Command {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  group: string;
  action: () => void;
  roles?: string[];
  danger?: boolean;
}

interface SearchResult {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  group: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

// ─── Component ────────────────────────────────────────

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);
  const roles = React.useMemo(() => user?.roles || [], [user?.roles]);
  const primaryRole = roles[0] || 'USER';

  // ── Static Commands ──────────────────────────────────

  const allCommands: Command[] = [
    // Navigation
    {
      id: 'nav-dashboard', label: 'Dashboard', description: 'Bảng điều khiển tổng quan',
      icon: <LayoutDashboard size={15} />, group: '🧭 Điều hướng',
      action: () => { 
        const target = roles.includes('SUPER_ADMIN') ? 'sysadmin' : roles.includes('HR') ? 'hr' : roles.includes('SECURITY') ? 'security' : 'user';
        router.push(`/${target}/dashboard`); 
        onClose(); 
      },
    },
    {
      id: 'nav-profile', label: 'Hồ sơ cá nhân', description: 'Xem & chỉnh sửa thông tin',
      icon: <User size={15} />, group: '🧭 Điều hướng',
      action: () => { 
        const target = roles.includes('SUPER_ADMIN') ? 'sysadmin' : roles.includes('HR') ? 'hr' : roles.includes('SECURITY') ? 'security' : 'user';
        router.push(`/${target}/profile`); 
        onClose(); 
      },
    },
    {
      id: 'nav-settings', label: 'Cài đặt', description: 'Cấu hình cá nhân',
      icon: <Settings size={15} />, group: '🧭 Điều hướng',
      action: () => { 
        const target = roles.includes('SUPER_ADMIN') ? 'sysadmin' : roles.includes('HR') ? 'hr' : roles.includes('SECURITY') ? 'security' : 'user';
        router.push(`/${target}/settings`); 
        onClose(); 
      },
    },
    // Management — HR/Admin
    {
      id: 'mgmt-users', label: 'Quản lý Nhân sự', description: 'Danh sách nhân viên & thẻ RFID',
      icon: <Users size={15} />, group: '👥 Quản lý', roles: ['HR', 'SYSADMIN'],
      action: () => { router.push('/hr/users'); onClose(); },
    },
    {
      id: 'mgmt-zones', label: 'Khu vực (Zones)', description: 'Quản lý khu vực vật lý',
      icon: <MapPin size={15} />, group: '👥 Quản lý', roles: ['SYSADMIN'],
      action: () => { router.push('/sysadmin/zones'); onClose(); },
    },
    {
      id: 'mgmt-departments', label: 'Phòng ban', description: 'Cấu trúc phòng ban tổ chức',
      icon: <Building2 size={15} />, group: '👥 Quản lý', roles: ['SYSADMIN', 'HR'],
      action: () => { router.push('/sysadmin/departments'); onClose(); },
    },
    {
      id: 'mgmt-nodes', label: 'Thiết bị IoT', description: 'Trạng thái node ESP32',
      icon: <Cpu size={15} />, group: '👥 Quản lý', roles: ['SYSADMIN'],
      action: () => { router.push('/sysadmin/nodes'); onClose(); },
    },
    {
      id: 'mgmt-access-matrix', label: 'Ma trận Truy cập', description: 'Cấu hình Rule Role × Zone × Time',
      icon: <ClipboardList size={15} />, group: '👥 Quản lý', roles: ['SYSADMIN', 'HR'],
      action: () => { router.push('/sysadmin/access-matrix'); onClose(); },
    },
    {
      id: 'mgmt-rfid', label: 'Quản lý RFID', description: 'Gán & thu hồi thẻ RFID nhân viên',
      icon: <Key size={15} />, group: '👥 Quản lý', roles: ['HR', 'SYSADMIN'],
      action: () => { router.push('/hr/rfid-management'); onClose(); },
    },
    {
      id: 'mgmt-audit', label: 'Nhật ký Audit', description: 'Sổ cái bất biến thao tác Admin',
      icon: <FileSearch size={15} />, group: '👥 Quản lý', roles: ['SYSADMIN'],
      action: () => { router.push('/sysadmin/audit'); onClose(); },
    },
    {
      id: 'mgmt-reports', label: 'Báo cáo Nhân sự', description: 'Báo cáo truy cập theo tháng & phòng ban',
      icon: <FileSearch size={15} />, group: '👥 Quản lý', roles: ['HR', 'SYSADMIN'],
      action: () => { router.push('/hr/reports'); onClose(); },
    },
    // Quick Actions — Security/Admin
    {
      id: 'action-live-monitor', label: 'Live Monitor', description: 'Màn hình giám sát thời gian thực',
      icon: <AlarmClock size={15} />, group: '⚡ Hành động nhanh', roles: ['SECURITY', 'SYSADMIN'],
      action: () => { router.push('/security/live-monitor'); onClose(); },
    },
    {
      id: 'action-alerts', label: 'Cảnh báo An ninh', description: 'Xem & xử lý cảnh báo đang chờ',
      icon: <ShieldAlert size={15} />, group: '⚡ Hành động nhanh', roles: ['SECURITY', 'SYSADMIN'],
      action: () => { router.push('/security/alerts'); onClose(); },
    },
    {
      id: 'action-lockdown', label: '🔴 Kích hoạt Lockdown', description: 'Phong tỏa toàn bộ tòa nhà ngay lập tức',
      icon: <Zap size={15} />, group: '⚡ Hành động nhanh', roles: ['SECURITY', 'SYSADMIN'],
      danger: true,
      action: async () => {
        onClose();
        try {
          await apiClient.post('/security/lockdown');
          toast({ title: '🔴 LOCKDOWN ĐÃ KÍCH HOẠT', message: 'Lệnh phong tỏa toàn hệ thống đã được phát qua MQTT.', variant: 'error' });
        } catch {
          toast({ title: 'Lỗi Lockdown', message: 'Không thể gửi lệnh. Kiểm tra kết nối backend.', variant: 'error' });
        }
      },
    },
    // User actions
    {
      id: 'user-qr', label: 'QR Truy cập', description: 'Mã QR xoay 30 giây thay thẻ RFID',
      icon: <Key size={15} />, group: '🧭 Điều hướng', roles: ['USER'],
      action: () => { router.push('/user/credential'); onClose(); },
    },
    {
      id: 'user-history', label: 'Lịch sử Truy cập', description: 'Xem lịch sử vào/ra của tôi',
      icon: <FileSearch size={15} />, group: '🧭 Điều hướng', roles: ['USER'],
      action: () => { router.push('/user/history'); onClose(); },
    },
    {
      id: 'user-guests', label: 'Bảo lãnh Khách', description: 'Cấp quyền vào cho khách của tôi',
      icon: <Users size={15} />, group: '🧭 Điều hướng', roles: ['USER'],
      action: () => { router.push('/user/guests'); onClose(); },
    },
    // Account
    {
      id: 'account-logout', label: 'Đăng xuất', description: 'Thoát phiên làm việc hiện tại',
      icon: <LogOut size={15} />, group: '🔒 Tài khoản', danger: true,
      action: () => { logout(); onClose(); },
    },
  ];

  const roleFiltered = allCommands.filter(
    (cmd) => !cmd.roles || cmd.roles.some(r => roles.includes(r))
  );

  // ── Live API Search ──────────────────────────────────

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      if (searchResults.length > 0) setSearchResults([]);
      if (isSearching) setIsSearching(false);
      return;
    }

    const fetchResults = async () => {
      setIsSearching(true);
      const results: SearchResult[] = [];

      try {
        // Search users (HR/Admin only)
        if (roles.includes('HR') || roles.includes('SUPER_ADMIN')) {
          const resp = await apiClient.get(`/users?search=${encodeURIComponent(debouncedQuery)}&limit=4`);
          const users = resp.data?.data || [];
          users.forEach((u: any) => {
            results.push({
              id: `user-${u.id}`,
              label: u.full_name,
              description: `${u.roles?.[0]?.role_name || 'USER'} · ${u.email}`,
              icon: <User size={15} />,
              group: '👤 Nhân sự tìm thấy',
              action: () => { router.push('/hr/users'); onClose(); },
            });
          });
        }

        // Search zones (Admin only)
        if (roles.includes('SUPER_ADMIN')) {
          const resp = await apiClient.get(`/zones`);
          const zones: any[] = resp.data || [];
          const matched = zones.filter((z: any) =>
            z.name?.toLowerCase().includes(debouncedQuery.toLowerCase())
          ).slice(0, 3);
          matched.forEach((z: any) => {
            results.push({
              id: `zone-${z.id}`,
              label: z.name,
              description: `Khu vực · ${z.description || 'Không có mô tả'}`,
              icon: <MapPin size={15} />,
              group: '🗺️ Khu vực tìm thấy',
              action: () => { router.push('/sysadmin/zones'); onClose(); },
            });
          });
        }

        // Search departments (Admin/HR)
        if (roles.includes('HR') || roles.includes('SUPER_ADMIN')) {
          const resp = await apiClient.get(`/departments`);
          const depts: any[] = resp.data || [];
          const matched = depts.filter((d: any) =>
            d.name?.toLowerCase().includes(debouncedQuery.toLowerCase())
          ).slice(0, 3);
          matched.forEach((d: any) => {
            results.push({
              id: `dept-${d.id}`,
              label: d.name,
              description: `Phòng ban tổ chức`,
              icon: <Building2 size={15} />,
              group: '🏢 Phòng ban tìm thấy',
              action: () => { router.push('/sysadmin/departments'); onClose(); },
            });
          });
        }

        // Search devices (Admin only)
        if (roles.includes('SUPER_ADMIN')) {
          const resp = await apiClient.get('/devices');
          const devices: any[] = resp.data || [];
          const matched = devices.filter((d: any) =>
            d.device_name?.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
            d.mac_address?.toLowerCase().includes(debouncedQuery.toLowerCase())
          ).slice(0, 3);
          matched.forEach((d: any) => {
            results.push({
              id: `device-${d.id}`,
              label: d.device_name || d.mac_address,
              description: `Thiết bị IoT · ${d.is_online ? '🟢 Online' : '🔴 Offline'}`,
              icon: <Cpu size={15} />,
              group: '📡 Thiết bị tìm thấy',
              action: () => { router.push('/sysadmin/nodes'); onClose(); },
            });
          });
        }
      } catch {
        // silently fail — falling back to command-only results
      } finally {
        setIsSearching(false);
      }

      setSearchResults(results);
    };

    fetchResults();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, roles]);

  // ── Compute displayed list ───────────────────────────

  const filteredCommands = debouncedQuery.length >= 2
    ? roleFiltered.filter(
        (cmd) =>
          cmd.label.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
          (cmd.description || '').toLowerCase().includes(debouncedQuery.toLowerCase())
      )
    : roleFiltered;

  // Combine API results + filtered commands
  const flatList: (SearchResult | Command)[] = [
    ...(debouncedQuery.length >= 2 ? searchResults : []),
    ...filteredCommands,
  ];

  // Group items
  const groups = flatList.reduce<Record<string, (SearchResult | Command)[]>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  // Reset active index when list changes
  useEffect(() => {
    setActiveIndex(0);
  }, [debouncedQuery]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSearchResults([]);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, flatList.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = flatList[activeIndex];
        if (item) item.action();
      } else if (e.key === 'Escape') {
        onClose();
      }
    },
    [flatList, activeIndex, onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-[12vh]"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div
        className="relative w-full max-w-xl mx-4 bg-white shadow-2xl overflow-hidden"
        style={{ borderRadius: 0 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm & Menu lệnh nhanh"
      >
        {/* Search input */}
        <div className="flex items-center border-b border-[#F0F0F0] px-4">
          {isSearching ? (
            <Loader2 size={16} className="text-[#4680FF] shrink-0 mr-3 animate-spin" />
          ) : (
            <Search size={16} className="text-gray-400 shrink-0 mr-3" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm nhân viên, thiết bị, khu vực, lệnh..."
            className="flex-1 h-14 text-sm font-medium text-[#262626] placeholder-gray-300 outline-none bg-transparent"
            role="combobox"
            aria-expanded="true"
            aria-haspopup="listbox"
            aria-autocomplete="list"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={14} />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors ml-1"
            aria-label="Đóng"
          >
            <X size={14} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[460px] overflow-y-auto custom-scrollbar" role="listbox">
          {flatList.length === 0 && !isSearching ? (
            <div className="py-12 text-center">
              <Search size={24} className="mx-auto text-gray-200 mb-3" />
              <p className="text-[11px] font-bold text-gray-300 uppercase tracking-widest">
                {debouncedQuery.length >= 2 ? 'Không tìm thấy kết quả nào' : 'Không tìm thấy lệnh nào'}
              </p>
            </div>
          ) : isSearching && searchResults.length === 0 && filteredCommands.length === 0 ? (
            <div className="py-8 text-center">
              <Loader2 size={20} className="mx-auto text-[#4680FF] mb-2 animate-spin" />
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Đang tìm kiếm...</p>
            </div>
          ) : (
            Object.entries(groups).map(([groupName, items]) => (
              <div key={groupName}>
                <div className="px-4 pt-4 pb-1.5 flex items-center justify-between">
                  <span className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em]">
                    {groupName}
                  </span>
                  <span className="text-[9px] font-bold text-gray-300 uppercase">
                    {items.length}
                  </span>
                </div>
                {items.map((item) => {
                  const globalIndex = flatList.findIndex((c) => c.id === item.id);
                  const isActive = globalIndex === activeIndex;
                  const isDanger = (item as Command).danger;
                  return (
                    <button
                      key={item.id}
                      role="option"
                      aria-selected={isActive}
                      onClick={item.action}
                      onMouseEnter={() => setActiveIndex(globalIndex)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 transition-all text-left group ${
                        isActive ? 'bg-[#4680FF] text-white' : 'hover:bg-gray-50'
                      } ${isDanger && !isActive ? 'text-red-500' : ''}`}
                    >
                      <span className={`shrink-0 p-1.5 ${
                        isActive ? 'bg-white/20 text-white' :
                        isDanger ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {item.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`text-[12px] font-bold truncate ${
                          isActive ? 'text-white' : isDanger ? 'text-red-600' : 'text-[#262626]'
                        }`}>
                          {item.label}
                        </p>
                        {item.description && (
                          <p className={`text-[10px] truncate mt-0.5 ${
                            isActive ? 'text-white/70' : 'text-gray-400'
                          }`}>
                            {item.description}
                          </p>
                        )}
                      </div>
                      <ChevronRight size={12} className={`shrink-0 ${isActive ? 'text-white/60' : 'text-gray-300'}`} />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#F0F0F0] px-4 py-2.5 flex items-center space-x-4 bg-gray-50/50">
          <span className="text-[9px] font-bold text-gray-400 flex items-center space-x-1">
            <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 text-[8px] font-mono rounded-sm shadow-sm">↑↓</kbd>
            <span>Chọn</span>
          </span>
          <span className="text-[9px] font-bold text-gray-400 flex items-center space-x-1">
            <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 text-[8px] font-mono rounded-sm shadow-sm">↵</kbd>
            <span>Mở</span>
          </span>
          <span className="text-[9px] font-bold text-gray-400 flex items-center space-x-1">
            <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 text-[8px] font-mono rounded-sm shadow-sm">Esc</kbd>
            <span>Đóng</span>
          </span>
          <div className="ml-auto flex items-center space-x-1.5">
            {debouncedQuery.length >= 2 && (
              <span className="text-[9px] font-bold text-[#4680FF] bg-blue-50 px-2 py-0.5 rounded-sm">
                {flatList.length} kết quả
              </span>
            )}
            <Shield size={10} className="text-[#4680FF]" />
            <span className="text-[9px] font-bold text-[#4680FF] uppercase tracking-widest">SAMS</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Global Ctrl+K hook ───────────────────────────────

export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return { isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false) };
}
