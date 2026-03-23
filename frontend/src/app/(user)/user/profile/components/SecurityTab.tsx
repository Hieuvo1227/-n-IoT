'use client';

import React, { useState } from 'react';
import { Lock, AlertCircle, Save, Loader2, RotateCcw } from 'lucide-react';
import { useForm } from 'react-hook-form';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { useToast } from '@/components/shared/Toast';

export default function SecurityTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  const onChangePassword = async (data: any) => {
    if (data.new_password !== data.confirm_password) {
      return toast({ title: 'VALIDATION', message: 'Mật khẩu mới và xác nhận không khớp.', variant: 'error' });
    }
    try {
      setLoading(true);
      await apiClient.post('/account/change-password', {
        old_password: data.old_password,
        new_password: data.new_password,
      });
      reset();
      toast({ 
        title: 'BẢO MẬT ĐÃ ĐƯỢC CẬP NHẬT', 
        message: 'Mật khẩu của bạn đã được thay đổi. Các phiên làm việc cũ sẽ sớm bị thu hồi.', 
        variant: 'success' 
      });
    } catch (e: any) {
      toast({ title: 'LỖI CẬP NHẬT', message: e.response?.data?.message || 'Không thể thay đổi mật khẩu.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Giao thức Bảo mật" description="Quản lý tham số xác thực và xoay vòng mã khóa truy cập cá nhân.">
      <form onSubmit={handleSubmit(onChangePassword)} className="space-y-8 mt-10">
        <div className="p-6 bg-amber-50 border border-amber-100 flex items-start space-x-4">
          <AlertCircle size={20} className="text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-1">Xoay vòng Khóa (Key Rotation)</p>
            <p className="text-[9px] font-bold text-amber-600 leading-relaxed uppercase tracking-tight">
              Việc cập nhật mật khẩu sẽ lập tức thu hồi tất cả các token hiện có. Bạn sẽ cần đăng nhập lại trên các thiết bị khác sau khi hoàn tất.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Mật khẩu hiện tại</label>
            <div className="relative group">
               <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-300 group-focus-within:text-[#4680FF] transition-colors">
                  <Lock size={16} />
               </div>
               <input 
                 type="password"
                 {...register('old_password', { required: true })}
                 placeholder="••••••••"
                 className="w-full h-14 pl-12 pr-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold focus:ring-4 focus:ring-[#4680FF]/5 outline-none transition-all" 
               />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Mật khẩu mới (Private Key)</label>
              <input 
                type="password"
                {...register('new_password', { required: true })}
                className="w-full h-12 px-4 bg-[#F0F4FF] border-none rounded-none text-sm font-bold text-[#4680FF] focus:ring-4 focus:ring-[#4680FF]/10 outline-none" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Xác nhận mật khẩu mới</label>
              <input 
                type="password"
                {...register('confirm_password', { required: true })}
                className="w-full h-12 px-4 bg-[#F0F4FF] border-none rounded-none text-sm font-bold text-[#4680FF] focus:ring-4 focus:ring-[#4680FF]/10 outline-none" 
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#F8F9FA] flex flex-col md:flex-row items-center justify-between gap-6">
           <div className="flex items-center space-x-2 opacity-50">
              <RotateCcw size={14} className="text-gray-400" />
              <button type="button" onClick={() => reset()} className="text-[9px] font-bold uppercase tracking-widest hover:text-black">Hủy thay đổi</button>
           </div>
           <button 
             type="submit"
             disabled={loading}
             className="w-full md:w-auto h-12 px-10 bg-black text-white rounded-none font-bold text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-black/20 hover:scale-[1.02] transition-all flex items-center justify-center space-x-3 disabled:opacity-50"
           >
             {loading ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />}
             <span>Xác nhận Thay đổi</span>
           </button>
        </div>
      </form>
    </Card>
  );
}
