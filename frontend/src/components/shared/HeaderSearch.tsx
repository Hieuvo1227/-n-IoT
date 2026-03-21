'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, X, Loader2, TrendingUp, Clock, User, MapPin, Cpu,
  LayoutDashboard, Shield, FileSearch, Zap, Users, Building2,
  Key, ChevronRight, Sparkles, AlarmClock
} from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import apiClient from '@/lib/api-client';
import { useDebounce } from '@/hooks/useDebounce';

// ───────────────────────────────────────────────────────────────
//  Natural Language Intent Map — Vietnamese & English
// ───────────────────────────────────────────────────────────────

interface Intent {
  id: string;
  keywords: string[];       // trigger words (case-insensitive, partial match)
  label: string;
  labelEn?: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  roles?: string[];
}

const INTENTS: Intent[] = [
  // Dashboard
  {
    id: 'dash', keywords: ['dashboard','trang chủ','bảng điều','bảng điều khiển','overview','tổng quan','home','màn hình chính'],
    label: 'Bảng điều khiển', labelEn: 'Dashboard',
    description: 'Xem tổng quan hệ thống', icon: <LayoutDashboard size={14} />,
    href: '',// resolved dynamically
  },
  // Users
  {
    id: 'users', keywords: ['nhân viên','nhân sự','nhân viên','users','employees','staff','people','người','onboard','tiếp nhận'],
    label: 'Quản lý Nhân sự', labelEn: 'Employee Management',
    description: 'Danh sách nhân viên, RFID, thẻ truy cập', icon: <Users size={14} />,
    href: '/hr/users', roles: ['HR', 'SUPER_ADMIN'],
  },
  // Zones
  {
    id: 'zones', keywords: ['zone','khu vực','vùng','area','phòng','floor','tầng','khu','vị trí'],
    label: 'Khu vực (Zones)', labelEn: 'Access Zones',
    description: 'Quản lý khu vực vật lý trong tòa nhà', icon: <MapPin size={14} />,
    href: '/sysadmin/zones', roles: ['SUPER_ADMIN'],
  },
  // Devices / IoT
  {
    id: 'devices', keywords: ['thiết bị','device','iot','esp32','node','nodes','máy','hardware','reader','đầu đọc','raspberry','arduino','mqtt'],
    label: 'Thiết bị IoT', labelEn: 'IoT Nodes',
    description: 'Trạng thái ESP32, reboot, heartbeat', icon: <Cpu size={14} />,
    href: '/sysadmin/nodes', roles: ['SUPER_ADMIN'],
  },
  // Alerts
  {
    id: 'alerts', keywords: ['cảnh báo','alert','alarm','sự cố','incident','warning','nguy','nguy hiểm','threat','risk','xâm nhập','intrusion'],
    label: 'Cảnh báo An ninh', labelEn: 'Security Alerts',
    description: 'Xử lý sự cố bảo mật đang chờ', icon: <Shield size={14} />,
    href: '/security/alerts', roles: ['SECURITY', 'SUPER_ADMIN'],
  },
  // Live Monitor
  {
    id: 'monitor', keywords: ['live','monitor','giám sát','trực tiếp','real-time','realtime','luồng','stream','camera','stream','xem trực tiếp'],
    label: 'Live Monitor', labelEn: 'Live Feed',
    description: 'Màn hình giám sát truy cập thời gian thực', icon: <AlarmClock size={14} />,
    href: '/security/live-monitor', roles: ['SECURITY', 'SUPER_ADMIN'],
  },
  // Audit
  {
    id: 'audit', keywords: ['audit','log','nhật ký','lịch sử','history','activity','hoạt động','ai đã','ai làm','log','ghi lại','trace','track'],
    label: 'Nhật ký Audit', labelEn: 'Audit Logs',
    description: 'Sổ cái bất biến tất cả thao tác Admin', icon: <FileSearch size={14} />,
    href: '/sysadmin/audit', roles: ['SUPER_ADMIN'],
  },
  // Lockdown
  {
    id: 'lockdown', keywords: ['lockdown','khóa','lock','phong tỏa','khẩn cấp','emergency','dừng','close all','tắt cửa','cấm vào'],
    label: '🔴 Kích hoạt Lockdown', labelEn: 'Emergency Lockdown',
    description: 'Phong tỏa toàn bộ tòa nhà ngay lập tức', icon: <Zap size={14} />,
    href: '__lockdown__', roles: ['SECURITY', 'SUPER_ADMIN'],
  },
  // Access rules
  {
    id: 'rules', keywords: ['rule','quy tắc','quy định','policy','permission','quyền','truy cập','access control','ma trận','matrix','schedule','giờ làm','giờ vào'],
    label: 'Ma trận Truy cập', labelEn: 'Access Rules',
    description: 'Cấu hình Role × Zone × Giờ hoạt động', icon: <Key size={14} />,
    href: '/sysadmin/access-matrix', roles: ['SUPER_ADMIN', 'HR'],
  },
  // Departments
  {
    id: 'depts', keywords: ['phòng ban','department','dept','bộ phận','đơn vị','org','tổ chức','team','nhóm'],
    label: 'Phòng ban', labelEn: 'Departments',
    description: 'Cấu trúc tổ chức và phân cấp nhân sự', icon: <Building2 size={14} />,
    href: '/sysadmin/departments', roles: ['SUPER_ADMIN', 'HR'],
  },
  // RFID
  {
    id: 'rfid', keywords: ['rfid','thẻ','card','swipe','quẹt','tag','badge','cấp thẻ','thu hồi','revoke'],
    label: 'Quản lý RFID', labelEn: 'RFID Cards',
    description: 'Gán & thu hồi thẻ RFID nhân viên', icon: <Key size={14} />,
    href: '/hr/rfid-management', roles: ['HR', 'SUPER_ADMIN'],
  },
  // QR Credential
  {
    id: 'qr', keywords: ['qr','mã qr','qr code','credential','chứng minh','thẻ số','digital card','mobile access','mã truy cập'],
    label: 'QR Truy cập', labelEn: 'QR Credential',
    description: 'Mã QR thay thế thẻ RFID trên điện thoại', icon: <Key size={14} />,
    href: '/user/credential', roles: ['USER'],
  },
  // Guests
  {
    id: 'guests', keywords: ['guest','khách','bảo lãnh','visitor','invite','mời','tạm thời','temporary','pass','vãng lai'],
    label: 'Bảo lãnh Khách', labelEn: 'Guest Pass',
    description: 'Cấp quyền vào tòa nhà cho khách của tôi', icon: <Users size={14} />,
    href: '/user/guests', roles: ['USER'],
  },
  // Reports
  {
    id: 'reports', keywords: ['báo cáo','report','export','csv','thống kê','statistics','phân tích','analytics','xuất','summary','tháng','tổng hợp'],
    label: 'Báo cáo', labelEn: 'Reports',
    description: 'Xuất báo cáo truy cập theo phòng ban', icon: <FileSearch size={14} />,
    href: '/hr/reports', roles: ['HR', 'SUPER_ADMIN'],
  },
  // Profile
  {
    id: 'profile', keywords: ['profile','hồ sơ','cá nhân','thông tin','bản thân','avatar','ảnh','tài khoản','account','me'],
    label: 'Hồ sơ cá nhân', labelEn: 'My Profile',
    description: 'Chỉnh sửa thông tin và mật khẩu cá nhân', icon: <User size={14} />,
    href: '',// resolved dynamically
  },
  // Settings
  {
    id: 'settings', keywords: ['cài đặt','setting','config','cấu hình','preferences','tuỳ chỉnh','customize','option'],
    label: 'Cài đặt', labelEn: 'Settings',
    description: 'Tùy chỉnh ngôn ngữ, thông báo, bảo mật', icon: <LayoutDashboard size={14} />,
    href: '',// resolved dynamically
  },
];

// Popular fallback suggestions when query is empty
const POPULAR: { label: string; labelEn: string; icon: React.ReactNode; href: string; roles?: string[] }[] = [
  { label: 'Dashboard', labelEn: 'Dashboard', icon: <LayoutDashboard size={14} />, href: '' },
  { label: 'Nhân sự', labelEn: 'Employees', icon: <Users size={14} />, href: '/hr/users', roles: ['HR', 'SUPER_ADMIN'] },
  { label: 'Cảnh báo', labelEn: 'Alerts', icon: <Shield size={14} />, href: '/security/alerts', roles: ['SECURITY', 'SUPER_ADMIN'] },
  { label: 'Live Monitor', labelEn: 'Live Monitor', icon: <AlarmClock size={14} />, href: '/security/live-monitor', roles: ['SECURITY', 'SUPER_ADMIN'] },
  { label: 'QR Truy cập', labelEn: 'QR Access', icon: <Key size={14} />, href: '/user/credential', roles: ['USER'] },
  { label: 'Nhật ký Audit', labelEn: 'Audit', icon: <FileSearch size={14} />, href: '/sysadmin/audit', roles: ['SUPER_ADMIN'] },
];

// ───────────────────────────────────────────────────────────────
//  Suggestion Rows
// ───────────────────────────────────────────────────────────────

interface SuggestionItem {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  group: string;
  action: () => void;
  highlight?: string; // matching text to bold
}

// ───────────────────────────────────────────────────────────────
//  Highlight matching substring
// ───────────────────────────────────────────────────────────────

function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-yellow-100 text-yellow-800 font-black rounded-sm px-0.5">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

// ───────────────────────────────────────────────────────────────
//  Main Component
// ───────────────────────────────────────────────────────────────

interface HeaderSearchProps {
  role: string;
  portalPrefix: string;
}

export const HeaderSearch: React.FC<HeaderSearchProps> = ({ role, portalPrefix }) => {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [liveResults, setLiveResults] = useState<SuggestionItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 250);

  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Open palette on Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Intent matching ──────────────────────────────────
  const matchIntents = useCallback((q: string): SuggestionItem[] => {
    if (!q || q.length < 1) return [];
    const lower = q.toLowerCase().trim();

    return INTENTS.filter((intent) => {
      // Role check
      if (intent.roles && !intent.roles.includes(role)) return false;
      // Keyword match
      return intent.keywords.some((kw) => kw.includes(lower) || lower.includes(kw));
    }).slice(0, 4).map((intent) => ({
      id: `intent-${intent.id}`,
      label: intent.label,
      description: intent.description,
      icon: intent.icon,
      group: '✨ Gợi ý nhanh',
      action: () => {
        const href = intent.href === '' 
          ? `${portalPrefix}/dashboard`
          : intent.href === '__lockdown__'
          ? '__lockdown__'
          : intent.href;
        
        if (href === '__lockdown__') {
          apiClient.post('/security/lockdown').catch(console.error);
        } else {
          router.push(href);
        }
        setQuery('');
        setIsOpen(false);
      },
    }));
  }, [role, portalPrefix, router]);

  // ── Live API search ──────────────────────────────────
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setLiveResults([]);
      setIsSearching(false);
      return;
    }

    const fetchLive = async () => {
      setIsSearching(true);
      const results: SuggestionItem[] = [];

      try {
        // Users — HR/Admin
        if (['HR', 'SUPER_ADMIN'].includes(role)) {
          const res = await apiClient.get(`/users?search=${encodeURIComponent(debouncedQuery)}&limit=5`);
          const items = res.data?.data || [];
          items.forEach((u: any) => {
            results.push({
              id: `u-${u.id}`,
              label: u.full_name,
              description: `${u.role?.role_name || 'USER'} · ${u.email}`,
              icon: u.avatar_url
                ? <img src={u.avatar_url} alt="" className="w-4 h-4 rounded-full object-cover" />
                : <User size={14} />,
              group: '👤 Nhân sự',
              action: () => { router.push('/hr/users'); setQuery(''); setIsOpen(false); },
            });
          });
        }

        // Zones — Admin
        if (role === 'SUPER_ADMIN') {
          const res = await apiClient.get('/zones');
          const zones: any[] = res.data || [];
          zones.filter((z: any) => z.name?.toLowerCase().includes(debouncedQuery.toLowerCase()))
            .slice(0, 3).forEach((z: any) => {
              results.push({
                id: `z-${z.id}`,
                label: z.name,
                description: `Khu vực · ${z.description || 'Tòa nhà'}`,
                icon: <MapPin size={14} />,
                group: '🗺️ Khu vực',
                action: () => { router.push('/sysadmin/zones'); setQuery(''); setIsOpen(false); },
              });
            });
        }

        // Departments — HR/Admin
        if (['HR', 'SUPER_ADMIN'].includes(role)) {
          const res = await apiClient.get('/departments');
          const depts: any[] = res.data || [];
          depts.filter((d: any) => d.name?.toLowerCase().includes(debouncedQuery.toLowerCase()))
            .slice(0, 3).forEach((d: any) => {
              results.push({
                id: `d-${d.id}`,
                label: d.name,
                description: `Phòng ban · ${d.member_count || 0} thành viên`,
                icon: <Building2 size={14} />,
                group: '🏢 Phòng ban',
                action: () => { router.push('/sysadmin/departments'); setQuery(''); setIsOpen(false); },
              });
            });
        }

        // IoT Devices — Admin
        if (role === 'SUPER_ADMIN') {
          const res = await apiClient.get('/devices');
          const devices: any[] = res.data || [];
          devices.filter((d: any) =>
            d.device_name?.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
            d.mac_address?.toLowerCase().includes(debouncedQuery.toLowerCase())
          ).slice(0, 3).forEach((d: any) => {
            results.push({
              id: `dev-${d.id}`,
              label: d.device_name || d.mac_address,
              description: `IoT Node · ${d.is_online ? '🟢 Online' : '🔴 Offline'}`,
              icon: <Cpu size={14} />,
              group: '📡 Thiết bị',
              action: () => { router.push('/sysadmin/nodes'); setQuery(''); setIsOpen(false); },
            });
          });
        }
      } catch {
        // silent fail
      } finally {
        setIsSearching(false);
      }

      setLiveResults(results);
    };

    fetchLive();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, role]);

  // ── Build final suggestion list ───────────────────────
  const intentSuggestions = matchIntents(query);
  const popularSuggestions: SuggestionItem[] = !query
    ? POPULAR.filter((p) => !p.roles || p.roles.includes(role)).map((p) => ({
        id: `pop-${p.label}`,
        label: p.label,
        description: p.labelEn,
        icon: p.icon,
        group: '🔥 Thường dùng',
        action: () => {
          router.push(p.href || `${portalPrefix}/dashboard`);
          setIsOpen(false);
        },
      }))
    : [];

  // Group-ordered suggestions
  const allSuggestions: SuggestionItem[] = [
    ...popularSuggestions,
    ...intentSuggestions,
    ...liveResults,
  ];

  const groups = allSuggestions.reduce<Record<string, SuggestionItem[]>>((acc, s) => {
    if (!acc[s.group]) acc[s.group] = [];
    acc[s.group].push(s);
    return acc;
  }, {});

  const flatList = allSuggestions;
  const hasResults = flatList.length > 0 || isSearching;

  // ── Keyboard navigation ───────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flatList.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && flatList[activeIndex]) {
        flatList[activeIndex].action();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className="relative max-w-sm w-full hidden md:block">
      {/* Input */}
      <div className={`flex items-center h-9 border transition-all group ${
        isOpen ? 'bg-white border-[#4680FF] shadow-md shadow-blue-100' : 'bg-[#F5F8FA] border-[#E1E8ED] hover:border-[#B0C4DE]'
      }`}>
        {isSearching
          ? <Loader2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4680FF] animate-spin pointer-events-none" />
          : <Search size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${isOpen ? 'text-[#4680FF]' : 'text-gray-400'}`} />
        }
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); setActiveIndex(-1); }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Tìm kiếm..."
          className="w-full h-full pl-9 pr-16 text-[12px] font-medium text-[#262626] placeholder-gray-400 outline-none bg-transparent"
          autoComplete="off"
          aria-label="Tìm kiếm"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          role="combobox"
        />

        {/* Right: clear btn or shortcut hint */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
          {query ? (
            <button
              onClick={() => { setQuery(''); inputRef.current?.focus(); }}
              className="p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={12} />
            </button>
          ) : (
            <kbd className="px-1.5 py-0.5 bg-white border border-[#E1E8ED] text-[8px] font-mono font-bold text-gray-400 rounded-sm shadow-sm">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          )}
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-[9998] top-full left-0 right-0 mt-1 bg-white border border-[#E1E8ED] shadow-xl overflow-hidden"
          style={{ minWidth: '360px' }}
        >
          {/* Loading state */}
          {isSearching && liveResults.length === 0 && intentSuggestions.length === 0 && (
            <div className="px-4 py-3 flex items-center space-x-2 text-[11px] text-gray-400">
              <Loader2 size={12} className="animate-spin text-[#4680FF]" />
              <span>Đang tìm kiếm...</span>
            </div>
          )}

          {/* No results */}
          {!isSearching && query.length >= 2 && flatList.length === 0 && (
            <div className="px-4 py-6 text-center">
              <Search size={20} className="mx-auto text-gray-200 mb-2" />
              <p className="text-[11px] text-gray-400 font-medium">
                Không tìm thấy kết quả cho <span className="font-bold text-[#262626]">"{query}"</span>
              </p>
              <p className="text-[9px] text-gray-300 mt-1 uppercase tracking-widest">
                Thử: tên nhân viên, tên khu vực, thiết bị IoT
              </p>
            </div>
          )}

          {/* Results grouped */}
          {Object.entries(groups).map(([groupName, items]) => (
            <div key={groupName}>
              {/* Group header */}
              <div className="px-4 pt-3 pb-1.5 flex items-center justify-between">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em]">
                  {groupName}
                </span>
                {items.length > 1 && (
                  <span className="text-[9px] text-gray-300">{items.length}</span>
                )}
              </div>

              {/* Items */}
              {items.map((item) => {
                const globalIdx = flatList.findIndex((f) => f.id === item.id);
                const isActive = globalIdx === activeIndex;
                return (
                  <button
                    key={item.id}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(globalIdx)}
                    onClick={item.action}
                    className={`w-full flex items-center space-x-3 px-4 py-2.5 text-left transition-colors ${
                      isActive ? 'bg-[#F0F4FF]' : 'hover:bg-gray-50'
                    }`}
                  >
                    {/* Icon */}
                    <span className={`shrink-0 p-1.5 rounded-sm ${
                      isActive ? 'bg-[#4680FF] text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {item.icon}
                    </span>
                    {/* Text */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-[12px] font-semibold truncate ${
                        isActive ? 'text-[#4680FF]' : 'text-[#262626]'
                      }`}>
                        <HighlightMatch text={item.label} query={query} />
                      </p>
                      <p className="text-[10px] text-gray-400 truncate mt-0.5">
                        <HighlightMatch text={item.description} query={query} />
                      </p>
                    </div>
                    <ChevronRight size={11} className={`shrink-0 ${isActive ? 'text-[#4680FF]' : 'text-gray-300'}`} />
                  </button>
                );
              })}
            </div>
          ))}

          {/* Footer */}
          {flatList.length > 0 && (
            <div className="border-t border-[#F8F9FA] px-4 py-2 flex items-center justify-between bg-gray-50/60">
              <div className="flex items-center space-x-3 text-[9px] text-gray-400">
                <span className="flex items-center space-x-1">
                  <kbd className="px-1 py-px bg-white border border-gray-200 rounded-sm text-[8px] font-mono shadow-sm">↑↓</kbd>
                  <span>Di chuyển</span>
                </span>
                <span className="flex items-center space-x-1">
                  <kbd className="px-1 py-px bg-white border border-gray-200 rounded-sm text-[8px] font-mono shadow-sm">↵</kbd>
                  <span>Chọn</span>
                </span>
                <span className="flex items-center space-x-1">
                  <kbd className="px-1 py-px bg-white border border-gray-200 rounded-sm text-[8px] font-mono shadow-sm">Esc</kbd>
                  <span>Đóng</span>
                </span>
              </div>
              {query.length >= 2 && (
                <span className="text-[9px] text-[#4680FF] font-bold">
                  {flatList.length} kết quả
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
