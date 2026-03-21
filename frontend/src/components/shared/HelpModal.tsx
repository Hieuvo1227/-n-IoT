'use client';

import React, { useState } from 'react';
import {
  X, HelpCircle, BookOpen, MessageSquare, Info, Keyboard,
  ChevronRight, Shield, Users, Cpu, LayoutDashboard, Key,
  ZapOff, QrCode, FileSearch, AlertTriangle, CheckCircle2,
  MapPin, ClipboardList, Bell, UserPlus, CreditCard
} from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabId = 'guide' | 'shortcuts' | 'faq' | 'contact';

// ── Role-specific guide content ───────────────────────

const ROLE_GUIDES: Record<string, {
  title: string;
  color: string;
  icon: React.ReactNode;
  sections: { icon: React.ReactNode; title: string; items: string[] }[];
}> = {
  SUPER_ADMIN: {
    title: 'Hướng dẫn SysAdmin',
    color: '#4680FF',
    icon: <Shield size={20} />,
    sections: [
      {
        icon: <LayoutDashboard size={14} />,
        title: 'Dashboard & Thống kê',
        items: [
          'Dashboard → Xem tổng quan: nhân sự, IoT nodes, sự kiện hôm nay, cảnh báo',
          'Biểu đồ xu hướng truy cập 7 ngày và mật độ khu vực',
          'Nút "Khởi động lại Cụm MQTT" → Reboot toàn bộ ESP32',
        ],
      },
      {
        icon: <Cpu size={14} />,
        title: 'Quản lý Thiết bị IoT',
        items: [
          'IoT Nodes → Xem trạng thái Heartbeat (Online/Offline) của từng ESP32',
          'Nhấn nút Reboot đơn lẻ hoặc Reboot Tất cả qua MQTT',
          'Mỗi thiết bị hiển thị: MAC Address, Zone gắn kết, lần ping cuối',
        ],
      },
      {
        icon: <ClipboardList size={14} />,
        title: 'Ma trận Truy cập',
        items: [
          'Access Matrix → Cấu hình Rule Role × Zone × Time',
          'Định nghĩa ngày trong tuần và khung giờ được phép cho từng vai trò',
          'Thay đổi có hiệu lực ngay lập tức — không cần khởi động lại',
        ],
      },
      {
        icon: <FileSearch size={14} />,
        title: 'Audit Logs',
        items: [
          'Lọc theo: Vai trò người thực hiện, HTTP Method, khoảng thời gian',
          'Mỗi entry ghi: tên Admin, action, endpoint, status code, payload',
          'Dữ liệu bất biến (append-only) trên MongoDB',
        ],
      },
    ],
  },
  HR: {
    title: 'Hướng dẫn HR',
    color: '#10b981',
    icon: <Users size={20} />,
    sections: [
      {
        icon: <UserPlus size={14} />,
        title: 'Tiếp nhận Nhân sự',
        items: [
          'Users → "Onboard Subject" → Nhập: Họ tên, Email, Mã NV, CMND, Phòng ban',
          'Import hàng loạt: Upload file CSV → Partial Failure (dòng lỗi ghi nhận riêng)',
          'Nhân viên mới có thể đăng nhập ngay với email và mật khẩu tạm',
        ],
      },
      {
        icon: <CreditCard size={14} />,
        title: 'Quản lý RFID',
        items: [
          'Chọn nhân viên → "Provision RFID" → Nhập UID thẻ (dạng HEX, VD: 88A244C1)',
          'Gán thẻ mới tự động vô hiệu hóa thẻ cũ trước đó',
          '"Revoke Access" → Khóa thẻ tức thì, ghi nhận sự kiện audit',
        ],
      },
      {
        icon: <ClipboardList size={14} />,
        title: 'Access Rules',
        items: [
          'Rules → Tạo/sửa/xóa quy tắc truy cập Role × Zone × Giờ',
          'Cấu hình từng ngày trong tuần riêng biệt',
          'Thay đổi đồng bộ ngay với SysAdmin Access Matrix',
        ],
      },
      {
        icon: <FileSearch size={14} />,
        title: 'Báo cáo',
        items: [
          'Reports → Tổng hợp truy cập theo nhân sự trong tháng',
          'Lọc theo phòng ban → Xuất CSV (UTF-8 BOM, tương thích Excel)',
          'Tên file tự động: access_report_YYYY-MM_DepName.csv',
        ],
      },
    ],
  },
  SECURITY: {
    title: 'Hướng dẫn Bảo vệ',
    color: '#ef4444',
    icon: <Shield size={20} />,
    sections: [
      {
        icon: <LayoutDashboard size={14} />,
        title: 'Live Monitor',
        items: [
          'Màn hình hiển thị mọi sự kiện quẹt thẻ theo thời gian thực (Socket.io)',
          'Màu xanh = GRANTED · Màu đỏ = DENIED · Risk Score > 75 = Cảnh báo',
          'Âm thanh báo động tự động khi có sự kiện nguy hiểm',
        ],
      },
      {
        icon: <AlertTriangle size={14} />,
        title: 'Xử lý Cảnh báo',
        items: [
          'Alerts → Bảng cảnh báo tự refresh mỗi 5 giây',
          'Nhấn "Xử lý" → Chọn: Resolved / False Alarm / Escalated → Ghi chú',
          'Badge đổi trạng thái ngay lập tức (Optimistic UI)',
        ],
      },
      {
        icon: <ZapOff size={14} />,
        title: 'Kích hoạt Lockdown',
        items: [
          'Nút "LOCKDOWN" (màu đỏ) → Phát lệnh MQTT tới toàn bộ ESP32',
          'Phản hồi trong vòng < 500ms',
          'Gỡ Lockdown: Bấm "Hủy kích hoạt" trên banner đỏ ở đầu trang',
        ],
      },
      {
        icon: <Bell size={14} />,
        title: 'Thông báo & Cảnh báo',
        items: [
          'Bell icon → Xem thông báo chưa đọc',
          'Rung điện thoại + âm thanh khi có cảnh báo Risk Score ≥ 75',
          'Cài app SAMS về màn hình chính để nhận thông báo nhanh hơn (PWA)',
        ],
      },
    ],
  },
  USER: {
    title: 'Hướng dẫn Nhân viên',
    color: '#64748b',
    icon: <Users size={20} />,
    sections: [
      {
        icon: <QrCode size={14} />,
        title: 'QR Truy cập',
        items: [
          'QR Credential → Mã QR tự động xoay mỗi 30 giây (JWT ngắn hạn)',
          'Dùng thay thẻ RFID — Hướng camera điện thoại vào đầu đọc ở cửa',
          'Extended QR (2-4h) → Dùng khi làm thêm giờ hoặc trường hợp đặc biệt',
        ],
      },
      {
        icon: <Key size={14} />,
        title: 'Báo mất thẻ RFID',
        items: [
          'Settings → "Báo mất thẻ" → Tất cả thẻ RFID bị vô hiệu hóa ngay lập tức',
          'Không cần liên hệ HR — Tự phục vụ (Self-Service)',
          'Sau đó liên hệ HR để được cấp thẻ mới',
        ],
      },
      {
        icon: <Users size={14} />,
        title: 'Bảo lãnh Khách',
        items: [
          'Guests → Nhập: Tên khách, khu vực được vào, thời gian hợp lệ',
          'Hệ thống sinh JWT Guest Pass gửi về cho khách (sắp có tính năng Email)',
          'Thu hồi quyền khách bất kỳ lúc nào — hiệu lực tức thì',
        ],
      },
      {
        icon: <FileSearch size={14} />,
        title: 'Lịch sử Truy cập',
        items: [
          'History → Xem 100 sự kiện vào/ra gần nhất',
          'Trạng thái GRANTED (xanh) / DENIED (đỏ) với timestamp chi tiết',
          'Phát hiện nếu ai đó dùng thẻ của bạn khi bạn không có ở đó',
        ],
      },
    ],
  },
};

// ── Keyboard Shortcuts ────────────────────────────────

const SHORTCUTS: { key: string; desc: string; roles?: string[] }[] = [
  { key: 'Ctrl + K', desc: 'Mở Menu Lệnh Nhanh / Tìm kiếm' },
  { key: '↑ ↓', desc: 'Di chuyển giữa các mục trong Palette' },
  { key: 'Enter', desc: 'Mở mục được chọn' },
  { key: 'Esc', desc: 'Đóng Palette hoặc Modal' },
  { key: 'Ctrl + K → "lock"', desc: 'Tìm nhanh lệnh Lockdown', roles: ['SECURITY', 'SUPER_ADMIN'] },
];

// ── FAQ ───────────────────────────────────────────────

const FAQ: { q: string; a: string; roles?: string[] }[] = [
  {
    q: 'Tôi không quẹt được thẻ vào cửa?',
    a: 'Kiểm tra: (1) Thẻ RFID đã được HR gán chưa? (2) Tài khoản có bị khóa không? (3) Khu vực bạn vào có nằm trong quyền hạn không? Liên hệ HR nếu vẫn bị từ chối.',
  },
  {
    q: 'Mã QR của tôi không hoạt động?',
    a: 'QR hết hạn sau 30 giây. Hãy để trang tự động làm mới và quét ngay. Đảm bảo màn hình đủ sáng và camera ESP32 không bị che khuất.',
    roles: ['USER'],
  },
  {
    q: 'ESP32 hiển thị Offline trong IoT Nodes?',
    a: 'Kiểm tra nguồn điện và kết nối WiFi của thiết bị. Thử nhấn "Reboot" từ IoT Nodes dashboard. Nếu vẫn lỗi sau 2 phút, thiết bị có thể cần kiểm tra vật lý.',
    roles: ['SUPER_ADMIN'],
  },
  {
    q: 'Làm sao để xem ai đã vào cửa lúc X giờ?',
    a: 'SysAdmin/Security: Mở Live Monitor lọc theo thời gian, hoặc vào Audit Logs để tra cứu chi tiết. HR: vào Reports lọc theo nhân sự và ngày.',
    roles: ['SUPER_ADMIN', 'HR', 'SECURITY'],
  },
  {
    q: 'Tôi quên mật khẩu, làm sao đặt lại?',
    a: 'Trên trang đăng nhập, nhấn "Quên mật khẩu" → Nhập email → Kiểm tra hòm thư → Nhấn link đặt lại (hết hạn sau 15 phút).',
  },
  {
    q: 'Risk Score là gì?',
    a: 'Risk Score (0-100) đo mức độ bất thường của chuỗi quẹt thẻ trong 5 phút gần nhất. Score ≥ 75 → Tạo Security Alert tự động và phát cảnh báo âm thanh.',
    roles: ['SECURITY', 'SUPER_ADMIN'],
  },
];

// ── Component ─────────────────────────────────────────

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('guide');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const role = user?.role || 'USER';

  if (!isOpen) return null;

  const guide = ROLE_GUIDES[role] || ROLE_GUIDES.USER;
  const filteredFaq = FAQ.filter((f) => !f.roles || f.roles.includes(role));
  const filteredShortcuts = SHORTCUTS.filter((s) => !s.roles || s.roles.includes(role));

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'guide', label: 'Hướng dẫn', icon: <BookOpen size={13} /> },
    { id: 'shortcuts', label: 'Phím tắt', icon: <Keyboard size={13} /> },
    { id: 'faq', label: 'FAQ', icon: <HelpCircle size={13} /> },
    { id: 'contact', label: 'Liên hệ', icon: <MessageSquare size={13} /> },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg border border-[#E1E8ED] shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 text-white relative" style={{ backgroundColor: guide.color }}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 hover:bg-white/20 transition-colors"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
          <div className="flex items-center space-x-3 mb-1">
            <div className="p-2 bg-white/20">
              {guide.icon}
            </div>
            <div>
              <h2 className="text-lg font-bold font-sans tracking-tight uppercase italic">
                {guide.title}
              </h2>
              <p className="text-white/70 text-[9px] font-bold uppercase tracking-[0.2em]">
                SAMS v1.0 · Trung tâm Hỗ trợ
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#F0F0F0] bg-[#F8F9FA]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-3 text-[9px] font-bold uppercase tracking-widest transition-all ${
                activeTab === tab.id
                  ? 'bg-white border-b-2 text-[#262626]'
                  : 'text-[#BFBFBF] hover:text-[#8C8C8C] hover:bg-white/50'
              }`}
              style={activeTab === tab.id ? { borderBottomColor: guide.color } : {}}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content — max height with scroll */}
        <div className="max-h-[420px] overflow-y-auto custom-scrollbar">

          {/* ── Tab: Guide ── */}
          {activeTab === 'guide' && (
            <div className="p-6 space-y-5">
              {guide.sections.map((section, idx) => (
                <div key={idx}>
                  <div className="flex items-center space-x-2 mb-3">
                    <span style={{ color: guide.color }}>{section.icon}</span>
                    <h3 className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-widest">
                      {section.title}
                    </h3>
                  </div>
                  <ul className="space-y-1.5">
                    {section.items.map((item, i) => (
                      <li key={i} className="flex items-start space-x-2 text-[11px] text-[#595959] leading-relaxed">
                        <CheckCircle2 size={11} className="shrink-0 mt-0.5" style={{ color: guide.color }} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* ── Tab: Shortcuts ── */}
          {activeTab === 'shortcuts' && (
            <div className="p-6 space-y-3">
              <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest mb-4">
                Phím tắt có hiệu lực trên tất cả các trang
              </p>
              {filteredShortcuts.map((s, i) => (
                <div key={i} className="flex items-center justify-between py-2.5 border-b border-[#F8F9FA] last:border-0">
                  <span className="text-[11px] font-medium text-[#595959]">{s.desc}</span>
                  <div className="flex items-center space-x-1">
                    {s.key.split(' + ').map((k, ki, arr) => (
                      <React.Fragment key={ki}>
                        <kbd className="px-2 py-1 bg-[#F0F0F0] border border-[#E0E0E0] text-[9px] font-mono font-bold text-[#262626] rounded-sm shadow-sm">
                          {k}
                        </kbd>
                        {ki < arr.length - 1 && (
                          <span className="text-[9px] text-gray-400">+</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
              <div className="mt-4 p-3 bg-blue-50 text-[10px] font-bold text-blue-700 uppercase tracking-widest">
                💡 Mẹo: Nhấn <kbd className="px-1 py-0.5 bg-white rounded text-[9px]">Ctrl+K</kbd> bất cứ lúc nào để tìm kiếm
              </div>
            </div>
          )}

          {/* ── Tab: FAQ ── */}
          {activeTab === 'faq' && (
            <div className="p-6 space-y-2">
              {filteredFaq.map((f, i) => (
                <div key={i} className="border border-[#F0F0F0] overflow-hidden">
                  <button
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-[#F8F9FA] transition-colors"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  >
                    <span className="text-[11px] font-bold text-[#262626] pr-4 leading-snug">{f.q}</span>
                    <ChevronRight
                      size={14}
                      className={`shrink-0 text-gray-400 transition-transform ${openFaq === i ? 'rotate-90' : ''}`}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="px-4 pb-4">
                      <p className="text-[11px] text-[#595959] leading-relaxed border-t border-[#F8F9FA] pt-3">
                        {f.a}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── Tab: Contact ── */}
          {activeTab === 'contact' && (
            <div className="p-6 space-y-4">
              <div className="p-4 border border-[#F0F4FF] bg-[#F0F4FF]/30 flex items-start space-x-3">
                <div className="p-2 bg-white shadow-sm" style={{ color: guide.color }}>
                  <MessageSquare size={16} />
                </div>
                <div>
                  <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase mb-1">Hỗ trợ Kỹ thuật</h3>
                  <p className="text-[10px] text-[#8C8C8C] font-bold uppercase tracking-tight mb-2">
                    Đội ngũ vận hành hệ thống IoT
                  </p>
                  <p className="text-[11px] font-bold text-[#262626]">📞 Hotline: 1900-SAMS (7267)</p>
                  <p className="text-[11px] font-bold text-[#262626]">📧 Email: support@sams.vn</p>
                  <p className="text-[10px] text-[#8C8C8C] mt-1 uppercase tracking-widest">Thứ 2 – Thứ 6 · 8:00 – 17:30</p>
                </div>
              </div>

              <div className="p-4 border border-gray-50 bg-gray-50 flex items-start space-x-3">
                <div className="p-2 bg-white shadow-sm border border-gray-100 text-amber-500">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase mb-1">Sự cố Khẩn cấp</h3>
                  <p className="text-[10px] text-[#8C8C8C] font-bold uppercase tracking-tight mb-2">
                    Hệ thống mất điện · Cửa kẹt · Xâm nhập
                  </p>
                  <p className="text-[11px] font-bold text-red-600">📞 Emergency: 0909-SAMS-911</p>
                  <p className="text-[10px] text-[#8C8C8C] mt-1 uppercase tracking-widest">24/7 · 365 ngày</p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-[9px] font-bold text-[#BFBFBF] uppercase tracking-[0.2em]">
                <div className="flex items-center space-x-2">
                  <Info size={11} />
                  <span>SAMS v1.0.0 · Build 2026.03.21</span>
                </div>
                <span style={{ color: guide.color }}>ENT Edition</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#F8F9FA] border-t border-[#F0F0F0] px-6 py-3 flex justify-between items-center">
          <span className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">
            Nhấn <kbd className="px-1 py-0.5 bg-white border border-gray-200 rounded text-[8px]">Ctrl+K</kbd> để tìm kiếm nhanh
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-white border border-[#E1E8ED] text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] hover:bg-gray-100 transition-all rounded-none"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
