'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { useForm } from 'react-hook-form';
import { User, Phone, Save, Loader2, Mail, CreditCard, Calendar, Landmark, Hash, Info, VenusMars } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { useToast } from '@/components/shared/Toast';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function PersonalDataTab() {
  const { toast } = useToast();
  const { data: user, mutate } = useSWR('/auth/me', fetcher);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit } = useForm();

  const onUpdateProfile = async (data: any) => {
    try {
      setLoading(true);
      await apiClient.patch('/account/profile', data);
      await mutate();
      if (typeof window !== 'undefined') window.location.reload(); // Force reload to sync with JWT/AuthContext if needed
      toast({ title: 'SUCCESS', message: 'Hồ sơ đã được cập nhật thành công', variant: 'success' });
    } catch (e: any) {
      toast({ title: 'ERROR', message: e.response?.data?.message || 'Không thể cập nhật hồ sơ', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="p-8 text-center animate-pulse text-[#BFBFBF] uppercase tracking-widest text-[10px]">Đang đồng bộ dữ liệu nhân sự...</div>;

  return (
    <Card title="Hồ sơ cá nhân" description="Quản lý và cập nhật thông tin nhận diện cơ bản trong hệ thống.">
      <form onSubmit={handleSubmit(onUpdateProfile)} className="space-y-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <User size={12} className="mr-2" /> Định danh nhân sự <span className="text-red-500 ml-1">*</span> <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Họ tên đầy đủ trên giấy tờ)</span>
            </label>
            <input 
              {...register('name')}
              defaultValue={user.full_name}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Phone size={12} className="mr-2" /> Số điện thoại <span className="text-red-500 ml-1">*</span> <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Số liên lạc chính)</span>
            </label>
            <input 
              {...register('phone')}
              defaultValue={user.phone}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Mail size={12} className="mr-2" /> Email Công vụ
            </label>
            <input 
              value={user.email}
              disabled
              className="w-full h-12 px-4 bg-[#F0F2F5] border-none rounded-none text-sm font-bold text-[#8C8C8C] cursor-not-allowed outline-none" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <User size={12} className="mr-2" /> Mã quản trị <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Mã ID duy nhất)</span>
            </label>
            <input 
              value={user.employee_code || 'SAMS-USER-001'}
              disabled
              className="w-full h-12 px-4 bg-[#F0F2F5] border-none rounded-none text-sm font-bold text-[#8C8C8C] cursor-not-allowed outline-none" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <VenusMars size={12} className="mr-2" /> Phân loại giới tính <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Giới tính pháp lý)</span>
            </label>
            <select
              {...register('gender')}
              defaultValue={user.gender}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none"
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
              <option value="Khác">Khác</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Landmark size={12} className="mr-2" /> Cơ quan cấp phát thẻ <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Công an tỉnh/Cục QL XNC)</span>
            </label>
            <input 
              {...register('id_card_location')}
              defaultValue={user.id_card_location}
              placeholder="Ví dụ: Cục CS QLHC về TTXH"
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <CreditCard size={12} className="mr-2" /> Số thẻ An ninh (CCCD/PASSPORT) <span className="text-red-500 ml-1">*</span> <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Căn cước công dân/Hộ chiếu)</span>
            </label>
            <input 
              {...register('id_card_number')}
              defaultValue={user.id_card_number}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Calendar size={12} className="mr-2" /> Ngày phát hành thẻ <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Ngày cấp ghi trên thẻ)</span>
            </label>
            <input 
              {...register('id_card_date')}
              type="date"
              defaultValue={user.id_card_date}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Hash size={12} className="mr-2" /> Mã định danh thuế, cá nhân <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Mã số thuế 10 hoặc 13 số)</span>
            </label>
            <input 
              {...register('tax_id')}
              defaultValue={user.tax_id}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
              <Calendar size={12} className="mr-2" /> Ngày cấp MST <span className="text-[8px] opacity-60 ml-2 font-normal lowercase">(Ngày đăng ký mã số thuế)</span>
            </label>
            <input 
              {...register('tax_id_date')}
              type="date"
              defaultValue={user.tax_id_date}
              className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
            />
          </div>
        </div>

        <div className="p-4 bg-blue-50/50 border-l-4 border-[#4680FF] space-y-3">
           <div className="flex items-center text-[#4680FF] space-x-2">
              <Info size={14} />
              <span className="text-[10px] font-black uppercase tracking-widest">Diễn giải thông số nhân diện</span>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] leading-relaxed text-[#595959]">
              <div>
                 <p><strong>Mã quản trị (Employee Code):</strong> Định danh duy nhất của nhân sự trong PostgreSQL. Dùng làm khóa chính cho các dịch vụ Audit và Phân quyền.</p>
                 <p className="mt-2"><strong>Thẻ An ninh (ID Card):</strong> Thông tin đối chiếu vật lý khi qua các trạm kiểm soát Access Control cấp cao.</p>
              </div>
              <div>
                 <p><strong>Mã định danh thuế:</strong> Thông số phục vụ quản lý nhân sự tập trung (HRM Integration). Không ảnh hưởng đến quyền truy cập cửa.</p>
                 <p className="mt-2"><strong>Cơ quan cấp phát:</strong> Dùng để xác thực tính pháp lý của hồ sơ nhân viên trong các tình huống khẩn cấp hoặc điều tra an ninh.</p>
              </div>
           </div>
        </div>

        <div className="pt-4 border-t border-[#F8F9FA]">
          <button 
            type="submit"
            disabled={loading}
            className="h-12 px-8 bg-[#262626] text-white rounded-none font-bold text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-black/10 hover:bg-black transition-all flex items-center space-x-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            <span>Lưu Thay đổi Nhận diện</span>
          </button>
        </div>
      </form>
    </Card>
  );
}
