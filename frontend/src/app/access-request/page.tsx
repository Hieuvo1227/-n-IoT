'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { 
  ShieldCheck, 
  MapPin, 
  User, 
  Mail, 
  Phone, 
  Building2, 
  MessageSquare, 
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import apiClient from '@/lib/api-client';
import { getFriendlyErrorMessage } from '@/lib/error-handler';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { FormField, Input, Select, Textarea } from '@/components/shared/FormPrimitives';

export default function PublicAccessRequestPage() {
  const [formData, setFormData] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    company: '',
    zone_id: '',
    reason: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch zones for selection
  const { data: zonesData } = useSWR('/zones/public', url => apiClient.get(url).then(res => res.data));
  const zones = zonesData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const { company, ...rest } = formData;
      const finalReason = company 
        ? `[Công ty: ${company}] ${formData.reason}`
        : formData.reason;

      await apiClient.post('/access-requests/public', {
        ...rest,
        zone_id: Number(formData.zone_id),
        reason: finalReason,
      });
      setSubmitted(true);
    } catch (err: any) {
      console.error('Request submission failed', err);
      // We assume 'vi' here as this page is currently localized in Vietnamese, but we can detect lang if needed
      const friendlyMsg = getFriendlyErrorMessage(err, 'vi');
      setError(friendlyMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F8FAFF] flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-10 text-center space-y-6 shadow-[0_24px_80px_rgba(70,128,255,0.08)] border-none">
          <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto animate-bounce">
            <CheckCircle2 size={40} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-[#262626] uppercase">Yêu cầu đã được gửi</h1>
            <p className="text-sm text-slate-500 font-medium">Hệ thống đã ghi nhận yêu cầu truy cập của bạn. Bộ phận an ninh sẽ xem xét và phản hồi qua email/số điện thoại bạn cung cấp.</p>
          </div>
          <div className="pt-4">
            <Link href="/login">
              <Button variant="secondary" className="w-full h-12 rounded-xl group">
                <ChevronLeft size={18} className="mr-2 group-hover:-translate-x-1 transition-transform" />
                Quay lại trang đăng nhập
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFF] relative overflow-hidden flex flex-col items-center py-12 px-6">
      <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-[#4680FF]/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center space-x-3 bg-white px-4 py-2 rounded-full border border-slate-200 shadow-sm">
             <ShieldCheck size={20} className="text-[#4680FF]" />
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">SAMS Security Protocol</span>
          </div>
          <h1 className="text-4xl font-black text-[#262626] tracking-tight italic uppercase">Yêu cầu quyền truy cập</h1>
          <p className="text-slate-500 max-w-md mx-auto text-sm font-medium">Dành cho khách tham quan, đối tác hoặc nhân sự mới chưa có tài khoản truy cập hệ thống.</p>
        </div>

        <Card className="p-8 lg:p-12 border-none shadow-[0_32px_100px_rgba(0,0,0,0.05)]">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
               <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-100 pb-2">Thông tin cá nhân</h3>
            </div>

            <FormField label="Họ và tên" required>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input 
                  required
                  value={formData.guest_name}
                  onChange={e => setFormData({...formData, guest_name: e.target.value})}
                  className="pl-12 h-14 bg-slate-50 border-none rounded-xl font-bold"
                  placeholder="Nguyễn Văn A" 
                />
              </div>
            </FormField>

            <FormField label="Địa chỉ Email" required>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input 
                  required
                  type="email"
                  value={formData.guest_email}
                  onChange={e => setFormData({...formData, guest_email: e.target.value})}
                  className="pl-12 h-14 bg-slate-50 border-none rounded-xl font-bold"
                  placeholder="example@email.com" 
                />
              </div>
            </FormField>

            <FormField label="Số điện thoại" required>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input 
                  required
                  value={formData.guest_phone}
                  onChange={e => setFormData({...formData, guest_phone: e.target.value})}
                  className="pl-12 h-14 bg-slate-50 border-none rounded-xl font-bold"
                  placeholder="09xx xxx xxx" 
                />
              </div>
            </FormField>

            <FormField label="Đơn vị / Công ty (nếu có)">
              <div className="relative">
                <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input 
                  value={formData.company}
                  onChange={e => setFormData({...formData, company: e.target.value})}
                  className="pl-12 h-14 bg-slate-50 border-none rounded-xl font-bold"
                  placeholder="Tên công ty / Tổ chức" 
                />
              </div>
            </FormField>

            <div className="md:col-span-2 pt-4">
               <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-100 pb-2">Nội dung yêu cầu</h3>
            </div>

            <FormField label="Khu vực yêu cầu truy cập" required>
              <div className="relative">
                <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                <Select
                  required
                  value={formData.zone_id}
                  onChange={e => setFormData({...formData, zone_id: e.target.value})}
                  className="pl-12 h-14 bg-slate-50 border-none rounded-xl font-bold"
                >
                  <option value="">Chọn khu vực...</option>
                  {zones.map((z: any) => (
                    <option key={z.id} value={z.id}>{z.zone_name}</option>
                  ))}
                </Select>
              </div>
            </FormField>

            <div className="md:col-span-2">
              <FormField label="Lý do truy cập" required>
                <div className="relative">
                  <MessageSquare size={16} className="absolute left-4 top-6 text-slate-400" />
                  <Textarea 
                    required
                    value={formData.reason}
                    onChange={e => setFormData({...formData, reason: e.target.value})}
                    className="pl-12 pt-5 h-32 bg-slate-50 border-none rounded-xl font-bold resize-none"
                    placeholder="Vui lòng mô tả chi tiết mục đích truy cập của bạn..." 
                  />
                </div>
              </FormField>
            </div>

            {error && (
              <div className="md:col-span-2 bg-red-50 text-red-500 p-4 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center space-x-3">
                 <AlertTriangle size={18} />
                 <span>{error}</span>
              </div>
            )}

            <div className="md:col-span-2 flex flex-col space-y-4 pt-6">
              <Button 
                type="submit" 
                isLoading={submitting}
                className="w-full h-16 bg-[#4680FF] hover:bg-[#004AEB] text-white rounded-2xl font-black uppercase text-xs tracking-[0.3em] shadow-xl shadow-[#4680FF]/20"
              >
                Gửi yêu cầu truy cập
              </Button>
              <Link href="/login" className="text-center text-[10px] font-black text-slate-400 hover:text-[#4680FF] uppercase tracking-widest transition-colors">
                Quay lại trang Đăng nhập
              </Link>
            </div>
          </form>
        </Card>

        <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em]">
           SAMS Security & Facility Management Solution
        </p>
      </div>
    </div>
  );
}
