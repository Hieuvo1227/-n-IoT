'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { useForm } from 'react-hook-form';
import { User, Phone, Save, Loader2, Mail, CreditCard, Calendar, Landmark, Hash, Fingerprint, BookOpen, Heart } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { useToast } from '@/components/shared/Toast';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

const inputCls = 'w-full h-11 px-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#262626] focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-transparent transition-all placeholder:text-[#BFBFBF] placeholder:font-normal placeholder:text-xs';
const selectCls = 'w-full h-11 px-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#262626] focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-transparent transition-all';
const disabledCls = 'w-full h-11 px-4 bg-[#F0F2F5] border border-[#F0F0F0] rounded-md text-sm font-medium text-[#8C8C8C] cursor-not-allowed';

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center space-x-2 pb-3 border-b border-[#F0F0F0]">
      <span className="text-amber-500">{icon}</span>
      <h3 className="text-xs font-bold text-[#262626] uppercase tracking-widest">{title}</h3>
    </div>
  );
}

function FieldWrap({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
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

export default function PersonalDataTab() {
  const { toast } = useToast();
  const { data: user, mutate } = useSWR('/auth/me', fetcher);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit } = useForm();

  const onUpdateProfile = async (data: any) => {
    try {
      setLoading(true);
      // Normalize empty strings to null
      const payload: any = {};
      Object.keys(data).forEach(k => { payload[k] = data[k] === '' ? null : data[k]; });
      await apiClient.patch('/account/profile', payload);
      await mutate();
      toast({ title: 'Hồ sơ đã cập nhật', message: 'Thông tin cá nhân đã được lưu thành công.', variant: 'success' });
    } catch (e: any) {
      toast({ title: 'Lỗi cập nhật', message: e.response?.data?.message || 'Không thể cập nhật hồ sơ.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="p-8 text-center animate-pulse text-[#BFBFBF] uppercase tracking-widest text-[10px]">Đang đồng bộ dữ liệu nhân sự...</div>;

  return (
    <Card className="border border-[#F0F0F0] rounded-lg p-8">
      <div className="mb-6">
        <h2 className="text-sm font-bold text-[#262626] uppercase tracking-wider">Thông số Nhân diện</h2>
        <p className="text-xs text-[#8C8C8C] mt-1">Quản lý và cập nhật thông tin nhận diện cơ bản trong hệ thống.</p>
      </div>

      <form onSubmit={handleSubmit(onUpdateProfile)} className="space-y-10">

        {/* ─── Thông tin Cơ bản ─── */}
        <div className="space-y-5">
          <SectionHeader icon={<User size={14} />} title="Thông tin Cơ bản" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldWrap label="Họ và tên" hint="Họ tên đầy đủ trên giấy tờ" required>
              <input {...register('name')} defaultValue={user.full_name} className={inputCls} placeholder="Nguyễn Văn A" />
            </FieldWrap>
            <FieldWrap label="Email công vụ" hint="Không thể thay đổi">
              <input value={user.email} disabled className={disabledCls} />
            </FieldWrap>
            <FieldWrap label="Mã nhân viên" hint="Mã định danh duy nhất trong hệ thống">
              <input value={user.employee_code || '—'} disabled className={disabledCls} />
            </FieldWrap>
            <FieldWrap label="Giới tính" hint="Giới tính pháp lý">
              <select {...register('gender')} defaultValue={user.gender} className={selectCls}>
                <option value="">— Chọn giới tính —</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </FieldWrap>
          </div>
        </div>

        {/* ─── Giấy tờ Pháp lý ─── */}
        <div className="space-y-5">
          <SectionHeader icon={<CreditCard size={14} />} title="Giấy tờ Pháp lý" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldWrap label="Số CCCD / Hộ chiếu" hint="Căn cước công dân hoặc hộ chiếu">
              <input {...register('id_card_number')} defaultValue={user.id_card_number} className={inputCls} placeholder="001203006789" />
            </FieldWrap>
            <FieldWrap label="Ngày cấp thẻ" hint="Ngày phát hành ghi trên thẻ">
              <input {...register('id_card_date')} type="date" defaultValue={user.id_card_date} className={inputCls} />
            </FieldWrap>
            <FieldWrap label="Nơi cấp thẻ" hint="Cơ quan ban hành (ví dụ: Cục Cảnh sát QLHC)">
              <input {...register('id_card_location')} defaultValue={user.id_card_location} className={inputCls} placeholder="Cục Cảnh sát QLHC về TTXH" />
            </FieldWrap>
            <FieldWrap label="Mã số thuế" hint="MST cá nhân 10 hoặc 13 số">
              <input {...register('tax_id')} defaultValue={user.tax_id} className={inputCls} placeholder="8123456789" />
            </FieldWrap>
            <FieldWrap label="Ngày đăng ký MST" hint="Ngày đăng ký mã số thuế">
              <input {...register('tax_id_date')} type="date" defaultValue={user.tax_id_date} className={inputCls} />
            </FieldWrap>
          </div>
        </div>

        {/* ─── Thông tin Cá nhân ─── */}
        <div className="space-y-5">
          <SectionHeader icon={<Fingerprint size={14} />} title="Thông tin Cá nhân" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldWrap label="Ngày sinh" hint="dd/mm/yyyy">
              <input {...register('birthday')} type="date" defaultValue={user.birthday} className={inputCls} />
            </FieldWrap>
            <FieldWrap label="Nơi sinh" hint="Tỉnh/thành nơi sinh">
              <input {...register('birth_place')} defaultValue={user.birth_place} className={inputCls} placeholder="Hà Nội" />
            </FieldWrap>
            <FieldWrap label="Quê quán" hint="Tỉnh quê theo giấy tờ">
              <input {...register('hometown')} defaultValue={user.hometown} className={inputCls} placeholder="Thanh Hóa" />
            </FieldWrap>
            <FieldWrap label="Quốc tịch" hint="Ví dụ: Việt Nam">
              <input {...register('nationality')} defaultValue={user.nationality} className={inputCls} placeholder="Việt Nam" />
            </FieldWrap>
            <FieldWrap label="Dân tộc" hint="Theo phân loại dân tộc Việt Nam">
              <input {...register('ethnicity')} defaultValue={user.ethnicity} className={inputCls} placeholder="Kinh" />
            </FieldWrap>
            <FieldWrap label="Tôn giáo" hint="Ví dụ: Không / Phật giáo">
              <input {...register('religion')} defaultValue={user.religion} className={inputCls} placeholder="Không" />
            </FieldWrap>
            <FieldWrap label="Tình trạng hôn nhân" hint="Trạng thái hiện tại">
              <select {...register('marital_status')} defaultValue={user.marital_status} className={selectCls}>
                <option value="">— Chọn tình trạng —</option>
                <option value="Độc thân">Độc thân</option>
                <option value="Đã kết hôn">Đã kết hôn</option>
                <option value="Ly hôn">Ly hôn</option>
                <option value="Góa">Góa</option>
              </select>
            </FieldWrap>
            <FieldWrap label="Trình độ văn hóa" hint="Tiểu học / THCS / THPT / Đại học">
              <input {...register('education_level')} defaultValue={user.education_level} className={inputCls} placeholder="Đại học" />
            </FieldWrap>
            <FieldWrap label="Học vị chuyên môn" hint="Cử nhân / Thạc sĩ / Tiến sĩ...">
              <input {...register('degree')} defaultValue={user.degree} className={inputCls} placeholder="Cử nhân Công nghệ thông tin" />
            </FieldWrap>
          </div>
        </div>

        {/* ─── Liên lạc & Khẩn cấp ─── */}
        <div className="space-y-5">
          <SectionHeader icon={<Heart size={14} />} title="Liên lạc & Khẩn cấp" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldWrap label="Số điện thoại chính" hint="Số liên lạc chính" required>
              <input {...register('phone')} defaultValue={user.phone} className={inputCls} placeholder="0912 345 678" />
            </FieldWrap>
            <FieldWrap label="Email phụ" hint="Email dự phòng cá nhân">
              <input {...register('secondary_email')} defaultValue={user.secondary_email} className={inputCls} placeholder="backup@gmail.com" />
            </FieldWrap>
            <FieldWrap label="Địa chỉ thường trú" hint="Địa chỉ cư trú hiện tại">
              <input {...register('address')} defaultValue={user.address} className={inputCls} placeholder="123 Nguyễn Huệ, Quận 1, TP.HCM" />
            </FieldWrap>
          </div>

          <div className="pt-4 border-t border-[#F8F9FA] mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
              <FieldWrap label="Họ tên người thân" hint="Người liên hệ khẩn cấp">
                <input {...register('emergency_contact_name')} defaultValue={user.emergency_contact_name} className={inputCls} placeholder="Nguyễn Thị B" />
              </FieldWrap>
              <FieldWrap label="SĐT khẩn cấp" hint="Số liên lạc của người thân">
                <input {...register('emergency_contact_phone')} defaultValue={user.emergency_contact_phone} className={inputCls} placeholder="0911 222 333" />
              </FieldWrap>
            </div>
          </div>
        </div>

        {/* ─── Save Button ─── */}
        <div className="pt-4 border-t border-[#F0F0F0]">
          <button
            type="submit"
            disabled={loading}
            className="h-10 px-6 bg-[#262626] hover:bg-black text-white rounded-md text-xs font-bold uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 flex items-center space-x-2"
          >
            {loading ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
            <span>Lưu thay đổi</span>
          </button>
        </div>
      </form>
    </Card>
  );
}

