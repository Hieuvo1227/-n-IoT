'use client';

import React, { useState, useRef, useEffect } from 'react';
import apiClient from '@/lib/api-client';
import {
  User, Shield, Key, Camera, Save, History, Phone, Activity, Heart,
  FileText, Briefcase, Contact, Fingerprint, QrCode, Download,
  CheckCircle2, BadgeCheck, Lock, CreditCard, Loader2
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { FormField, Input } from '@/components/shared/FormPrimitives';
import { useAuth } from '@/modules/auth/AuthContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { PageHeader } from '@/components/shared/PageHeader';
import AccessLogsTab from '@/app/(user)/user/profile/components/AccessLogsTab';
import CredentialsTab from '@/app/(user)/user/profile/components/CredentialsTab';

export interface ProfileTheme {
  /** Hex accent color e.g. "#4680FF" */
  accent: string;
  /** Tailwind class for the active badge bg e.g. "bg-blue-50" */
  accentBg: string;
  /** Tailwind class for accent text e.g. "text-blue-600" */
  accentText: string;
  /** Tailwind class for the tab indicator bar e.g. "bg-[#4680FF]" */
  accentBar: string;
  /** Portal name shown in PageHeader e.g. "QUẢN TRỊ" */
  portalName: string;
  /** Human-readable role label e.g. "Super Admin" */
  roleLabel: string;
}

interface ThemedProfilePageProps {
  theme: ProfileTheme;
}

const emptyForm = {
  full_name: '', email: '', secondary_email: '', phone: '', address: '',
  employee_code: '', administrative_bio: '',
  emergency_contact_name: '', emergency_contact_phone: '',
  id_card_number: '', id_card_date: '', id_card_location: '',
  tax_id: '', tax_id_date: '', gender: '',
  hometown: '', nationality: '', ethnicity: '', religion: '',
  birthday: '', birth_place: '', marital_status: '',
  education_level: '', degree: '',
};

export const ThemedProfilePage: React.FC<ThemedProfilePageProps> = ({ theme }) => {
  const { user, refreshProfile } = useAuth();
  const { alert } = useConfirm();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { language } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [activeTab, setActiveTab] = useState<'info' | 'personal' | 'contact' | 'activity' | 'credentials' | 'security'>('info');
  const [passwords, setPasswords] = useState({ password: '', confirmPassword: '' });

  useEffect(() => {
    apiClient.get('/users/me').then(res => {
      const d = res.data;
      setFormData({
        full_name: d.full_name || '',
        email: d.email || '',
        secondary_email: d.secondary_email || '',
        phone: d.phone || '',
        address: d.address || '',
        employee_code: d.employee_code || '',
        administrative_bio: d.administrative_bio || '',
        emergency_contact_name: d.emergency_contact_name || '',
        emergency_contact_phone: d.emergency_contact_phone || '',
        id_card_number: d.id_card_number || '',
        id_card_date: d.id_card_date || '',
        id_card_location: d.id_card_location || '',
        tax_id: d.tax_id || '',
        tax_id_date: d.tax_id_date || '',
        gender: d.gender || '',
        hometown: d.hometown || '',
        nationality: d.nationality || '',
        ethnicity: d.ethnicity || '',
        religion: d.religion || '',
        birthday: d.birthday || '',
        birth_place: d.birth_place || '',
        marital_status: d.marital_status || '',
        education_level: d.education_level || '',
        degree: d.degree || '',
      });
    }).catch(console.error);
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (passwords.password && passwords.password !== passwords.confirmPassword) {
      return alert({ title: 'Mật khẩu không khớp', message: 'Mật khẩu xác nhận không trùng. Vui lòng kiểm tra lại.', type: 'danger' });
    }
    setSaving(true);
    try {
      const payload: any = { ...formData };
      // Normalize empty strings to null
      Object.keys(payload).forEach(k => { if (payload[k] === '') payload[k] = null; });
      if (passwords.password) payload.password = passwords.password;

      await apiClient.patch('/users/me', payload);
      setPasswords({ password: '', confirmPassword: '' });
      toast({ title: 'Đã lưu hồ sơ', message: 'Thông tin cá nhân đã được cập nhật thành công.', variant: 'success' });
    } catch (err: any) {
      const msg = err.response?.data?.message;
      await alert({ title: 'Lỗi lưu hồ sơ', message: Array.isArray(msg) ? msg.join(', ') : (msg || 'Không thể cập nhật. Vui lòng thử lại.'), type: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      return toast({ title: 'File quá lớn', message: 'Ảnh không được vượt quá 2MB.', variant: 'error' });
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/account/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const url = res.data.avatar_url;
      setAvatarPreview(url.startsWith('http') ? url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${url}`);
      await refreshProfile();
      toast({ title: 'Đã cập nhật ảnh đại diện', message: 'Ảnh mới đã được lưu thành công.', variant: 'success' });
    } catch (err: any) {
      toast({ title: 'Tải ảnh thất bại', message: err.response?.data?.message || 'Không thể tải ảnh lên.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'w-full h-11 px-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#262626] focus:outline-none focus:ring-2 focus:border-transparent transition-all placeholder:text-[#BFBFBF] placeholder:font-normal placeholder:text-xs';
  const selectCls = 'w-full h-11 px-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#262626] focus:outline-none focus:ring-2 focus:border-transparent transition-all';
  const focusRing = `focus:ring-[${theme.accent}]/30`;

  const tabs = [
    { id: 'info',     label: 'THÔNG SỐ NHÂN DIỆN',  icon: User },
    { id: 'personal', label: 'THÔNG TIN CÁ NHÂN',   icon: Fingerprint },
    { id: 'contact',  label: 'LIÊN LẠC & KHẨN CẤP', icon: Contact },
    { id: 'activity', label: 'NHẬT KÝ TRUY CẬP',    icon: Activity },
    { id: 'credentials', label: 'QUẢN LÝ ĐỊNH DANH', icon: CreditCard },
    { id: 'security', label: 'LỚP BẢO MẬT',         icon: Lock },
  ];

  const avatarSrc = avatarPreview || (user?.avatar_url
    ? (user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}`)
    : null);

  return (
    <div className="max-w-[1240px] mx-auto px-4 space-y-6 pb-20 animate-in fade-in duration-500">
      <PageHeader
        title="HỒ SƠ CÁ NHÂN & KIỂM TOÁN"
        description="Quản lý hồ sơ công vụ, lịch sử truy cập và các tham số cá nhân trong hệ thống."
        portalName={theme.portalName}
      />

      <div className="flex flex-col md:flex-row gap-6">
        {/* ─── Sidebar ─── */}
        <div className="w-full md:w-80 shrink-0 space-y-6">
          {/* Avatar card */}
          <div className="bg-white border border-[#F0F0F0] rounded-lg p-6 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 rounded-t-lg" style={{ backgroundColor: theme.accent }} />

            {/* Avatar */}
            <div
              className="relative inline-block group cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-20 h-20 rounded-full border-2 border-white shadow-md overflow-hidden bg-[#F8F9FA] mx-auto flex items-center justify-center">
                {avatarSrc
                  ? <img src={avatarSrc} alt="Avatar" className="w-full h-full object-cover" />
                  : <User size={32} className="text-[#BFBFBF]" />}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                <Camera size={16} className="text-white" />
              </div>
              <input type="file" ref={fileInputRef} onChange={handleAvatarChange} className="hidden" accept="image/*" />
            </div>

            <div className="mt-4">
              <h2 className="text-base font-bold text-[#262626] tracking-tight">{formData.full_name || '—'}</h2>
              <span
                className={`inline-block mt-2 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded-full ${theme.accentBg} ${theme.accentText}`}
              >
                {theme.roleLabel}
              </span>
            </div>

            <div className="mt-4 pt-4 border-t border-[#F0F0F0] flex items-center justify-center space-x-2 opacity-60">
              <BadgeCheck size={12} style={{ color: theme.accent }} />
              <span className="text-[10px] font-semibold text-[#8C8C8C] uppercase tracking-widest">Verified Digital ID</span>
            </div>
          </div>

          {/* Tab nav */}
          <div className="flex flex-col space-y-1">
            {tabs.map(tab => {
              const isActive = activeTab === tab.id as any;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`h-12 px-5 flex items-center justify-between rounded-lg transition-all text-xs font-semibold uppercase tracking-wider group ${
                    isActive ? 'bg-[#262626] text-white shadow-md' : 'bg-white text-[#8C8C8C] border border-[#F0F0F0] hover:border-gray-300 hover:text-[#262626]'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <tab.icon size={15} style={isActive ? { color: theme.accent } : {}} className={!isActive ? 'group-hover:text-[#4680FF] transition-colors' : ''} />
                    <span>{tab.label}</span>
                  </div>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: theme.accent }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── Main Content ─── */}
        <div className="flex-1 animate-in slide-in-from-right-4 duration-300">

          {/* TAB: Thông số Nhân diện */}
          {activeTab === 'info' && (
            <div className="bg-white border border-[#F0F0F0] rounded-lg p-8 space-y-8">
              <SectionHeader icon={<User size={16} />} title="Thông tin Cơ bản" accent={theme.accent} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FieldGroup label="Họ và tên" hint="Họ tên đầy đủ trên giấy tờ" required>
                  <input className={`${inputCls} ${focusRing}`} value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} placeholder="Nguyễn Văn A" />
                </FieldGroup>
                <FieldGroup label="Mã nhân viên" hint="Mã định danh duy nhất trong hệ thống">
                  <input className={`${inputCls} bg-[#F0F2F5] text-[#8C8C8C] cursor-not-allowed`} value={formData.employee_code} disabled />
                </FieldGroup>
                <FieldGroup label="Giới tính" hint="Giới tính pháp lý">
                  <select className={`${selectCls} ${focusRing}`} value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                    <option value="">— Chọn giới tính —</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </FieldGroup>
                <FieldGroup label="Email công vụ" hint="Địa chỉ email đăng nhập hệ thống">
                  <input className={`${inputCls} bg-[#F0F2F5] text-[#8C8C8C] cursor-not-allowed`} value={formData.email} disabled />
                </FieldGroup>
              </div>

              <div className="pt-4 border-t border-[#F8F9FA]">
                <SectionHeader icon={<CreditCard size={16} />} title="Giấy tờ Pháp lý" accent={theme.accent} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                  <FieldGroup label="Số CCCD / Hộ chiếu" hint="Căn cước công dân hoặc số hộ chiếu">
                    <input className={`${inputCls} ${focusRing}`} value={formData.id_card_number} onChange={e => setFormData({ ...formData, id_card_number: e.target.value })} placeholder="001203006789" />
                  </FieldGroup>
                  <FieldGroup label="Ngày cấp thẻ" hint="Ngày phát hành ghi trên thẻ">
                    <input type="date" className={`${inputCls} ${focusRing}`} value={formData.id_card_date} onChange={e => setFormData({ ...formData, id_card_date: e.target.value })} />
                  </FieldGroup>
                  <FieldGroup label="Nơi cấp thẻ" hint="Cơ quan cấp (ví dụ: Cục Cảnh sát QLHC)">
                    <input className={`${inputCls} ${focusRing}`} value={formData.id_card_location} onChange={e => setFormData({ ...formData, id_card_location: e.target.value })} placeholder="Cục Cảnh sát QLHC về TTXH" />
                  </FieldGroup>
                  <FieldGroup label="Mã số thuế" hint="Mã số thuế cá nhân 10 hoặc 13 số">
                    <input className={`${inputCls} ${focusRing}`} value={formData.tax_id} onChange={e => setFormData({ ...formData, tax_id: e.target.value })} placeholder="8123456789" />
                  </FieldGroup>
                  <FieldGroup label="Ngày đăng ký MST" hint="Ngày đăng ký mã số thuế">
                    <input type="date" className={`${inputCls} ${focusRing}`} value={formData.tax_id_date} onChange={e => setFormData({ ...formData, tax_id_date: e.target.value })} />
                  </FieldGroup>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Thông tin Cá nhân */}
          {activeTab === 'personal' && (
            <div className="bg-white border border-[#F0F0F0] rounded-lg p-8 space-y-6">
              <SectionHeader icon={<Fingerprint size={16} />} title="Thông tin Cá nhân" accent={theme.accent} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FieldGroup label="Ngày sinh" hint="dd/mm/yyyy">
                  <input type="date" className={`${inputCls} ${focusRing}`} value={formData.birthday} onChange={e => setFormData({ ...formData, birthday: e.target.value })} />
                </FieldGroup>
                <FieldGroup label="Nơi sinh" hint="Tỉnh/thành nơi sinh">
                  <input className={`${inputCls} ${focusRing}`} value={formData.birth_place} onChange={e => setFormData({ ...formData, birth_place: e.target.value })} placeholder="Hà Nội" />
                </FieldGroup>
                <FieldGroup label="Quê quán" hint="Tỉnh quê theo giấy tờ">
                  <input className={`${inputCls} ${focusRing}`} value={formData.hometown} onChange={e => setFormData({ ...formData, hometown: e.target.value })} placeholder="Thanh Hóa" />
                </FieldGroup>
                <FieldGroup label="Quốc tịch" hint="Ví dụ: Việt Nam">
                  <input className={`${inputCls} ${focusRing}`} value={formData.nationality} onChange={e => setFormData({ ...formData, nationality: e.target.value })} placeholder="Việt Nam" />
                </FieldGroup>
                <FieldGroup label="Dân tộc" hint="Theo phân loại dân tộc Việt Nam">
                  <input className={`${inputCls} ${focusRing}`} value={formData.ethnicity} onChange={e => setFormData({ ...formData, ethnicity: e.target.value })} placeholder="Kinh" />
                </FieldGroup>
                <FieldGroup label="Tôn giáo" hint="Ví dụ: Không / Phật giáo / Thiên chúa giáo">
                  <input className={`${inputCls} ${focusRing}`} value={formData.religion} onChange={e => setFormData({ ...formData, religion: e.target.value })} placeholder="Không" />
                </FieldGroup>
                <FieldGroup label="Tình trạng hôn nhân" hint="Trạng thái hiện tại">
                  <select className={`${selectCls} ${focusRing}`} value={formData.marital_status} onChange={e => setFormData({ ...formData, marital_status: e.target.value })}>
                    <option value="">— Chọn tình trạng —</option>
                    <option value="Độc thân">Độc thân</option>
                    <option value="Đã kết hôn">Đã kết hôn</option>
                    <option value="Ly hôn">Ly hôn</option>
                    <option value="Góa">Góa</option>
                  </select>
                </FieldGroup>
                <FieldGroup label="Trình độ văn hóa" hint="Tiểu học / THCS / THPT / Đại học">
                  <input className={`${inputCls} ${focusRing}`} value={formData.education_level} onChange={e => setFormData({ ...formData, education_level: e.target.value })} placeholder="Đại học" />
                </FieldGroup>
                <FieldGroup label="Học vị chuyên môn" hint="Cử nhân / Thạc sĩ / Tiến sĩ...">
                  <input className={`${inputCls} ${focusRing}`} value={formData.degree} onChange={e => setFormData({ ...formData, degree: e.target.value })} placeholder="Cử nhân Công nghệ thông tin" />
                </FieldGroup>
              </div>
            </div>
          )}

          {/* TAB: Liên lạc & Khẩn cấp */}
          {activeTab === 'contact' && (
            <div className="bg-white border border-[#F0F0F0] rounded-lg p-8 space-y-8">
              <SectionHeader icon={<Phone size={16} />} title="Thông tin Liên lạc" accent={theme.accent} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FieldGroup label="Số điện thoại chính" hint="Số liên lạc chính" required>
                  <input className={`${inputCls} ${focusRing}`} value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="0912 345 678" />
                </FieldGroup>
                <FieldGroup label="Email phụ" hint="Email dự phòng">
                  <input type="email" className={`${inputCls} ${focusRing}`} value={formData.secondary_email} onChange={e => setFormData({ ...formData, secondary_email: e.target.value })} placeholder="backup@gmail.com" />
                </FieldGroup>
                <FieldGroup label="Địa chỉ thường trú" hint="Địa chỉ cư trú hiện tại">
                  <input className={`${inputCls} ${focusRing}`} value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="123 Nguyễn Huệ, Q.1, TP.HCM" />
                </FieldGroup>
              </div>

              <div className="pt-4 border-t border-[#F8F9FA]">
                <SectionHeader icon={<Heart size={16} />} title="Liên lạc Khẩn cấp" accent={theme.accent} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                  <FieldGroup label="Họ tên người thân" hint="Được liên lạc trong trường hợp khẩn">
                    <input className={`${inputCls} ${focusRing}`} value={formData.emergency_contact_name} onChange={e => setFormData({ ...formData, emergency_contact_name: e.target.value })} placeholder="Nguyễn Thị B" />
                  </FieldGroup>
                  <FieldGroup label="Số điện thoại khẩn cấp" hint="Số liên lạc của người thân">
                    <input className={`${inputCls} ${focusRing}`} value={formData.emergency_contact_phone} onChange={e => setFormData({ ...formData, emergency_contact_phone: e.target.value })} placeholder="0911 222 333" />
                  </FieldGroup>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Nhật ký Truy cập */}
          {activeTab === 'activity' && <AccessLogsTab />}

          {/* TAB: Quản lý Định danh */}
          {activeTab === 'credentials' && <CredentialsTab />}

          {/* TAB: Bảo mật */}
          {activeTab === 'security' && (
            <div className="bg-white border border-[#F0F0F0] rounded-lg p-8 space-y-8">
              <SectionHeader icon={<Key size={16} />} title="Đổi mật khẩu" accent={theme.accent} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FieldGroup label="Mật khẩu mới" hint="Tối thiểu 8 ký tự">
                  <input type="password" className={`${inputCls} ${focusRing}`} value={passwords.password} onChange={e => setPasswords({ ...passwords, password: e.target.value })} placeholder="••••••••••••" />
                </FieldGroup>
                <FieldGroup label="Xác nhận mật khẩu" hint="Nhập lại mật khẩu mới">
                  <input type="password" className={`${inputCls} ${focusRing}`} value={passwords.confirmPassword} onChange={e => setPasswords({ ...passwords, confirmPassword: e.target.value })} placeholder="••••••••••••" />
                </FieldGroup>
              </div>

              <div className="pt-4 border-t border-[#F8F9FA]">
                <SectionHeader icon={<FileText size={16} />} title="Ghi chú hành chính" accent={theme.accent} />
                <textarea
                  className={`mt-6 w-full min-h-[140px] px-4 py-3 bg-[#F8F9FA] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#262626] focus:outline-none focus:ring-2 transition-all resize-none placeholder:text-[#BFBFBF] placeholder:text-xs placeholder:font-normal ${focusRing}`}
                  value={formData.administrative_bio}
                  onChange={e => setFormData({ ...formData, administrative_bio: e.target.value })}
                  placeholder="Ghi chú hành chính, lý lịch tóm tắt hoặc các thông tin bổ sung cho hồ sơ nhân sự..."
                />
              </div>
            </div>
          )}
          {/* BUTTON: Lưu thay đổi (Góc phải dưới) */}
          {['info', 'personal', 'contact', 'security'].includes(activeTab) && (
            <div className="flex justify-end mt-8">
              <button
                onClick={handleSave}
                disabled={saving}
                className="h-12 px-10 bg-[#262626] text-white rounded-lg font-bold text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-105 transition-all flex items-center space-x-3 disabled:opacity-50"
              >
                {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} style={{ color: theme.accent }} />}
                <span>Lưu thay đổi hồ sơ</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─── Helper sub-components ─── */

function SectionHeader({ icon, title, accent }: { icon: React.ReactNode; title: string; accent: string }) {
  return (
    <div className="flex items-center space-x-3 pb-4 border-b border-[#F0F0F0]">
      <span style={{ color: accent }}>{icon}</span>
      <h3 className="text-xs font-bold text-[#262626] uppercase tracking-widest">{title}</h3>
    </div>
  );
}

function FieldGroup({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center text-xs font-semibold text-[#595959] uppercase tracking-wider">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
        {hint && <span className="ml-2 text-[10px] font-normal text-[#BFBFBF] normal-case lowercase">({hint})</span>}
      </label>
      {children}
    </div>
  );
}
