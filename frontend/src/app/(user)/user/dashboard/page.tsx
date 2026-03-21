'use client';

import React, { useState } from 'react';
import { 
  History, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  MapPin, 
  BadgeCheck, 
  QrCode, 
  ShieldAlert, 
  UserMinus,
  Loader2 
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useAuth } from '@/modules/auth/AuthContext';
import { Modal } from '@/components/shared/Modal';
import Link from 'next/link';
import useSWR from 'swr';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isLostCardModalOpen, setIsLostCardModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Fetch personal access logs - refresh every 10 seconds
  const { data: rawLogs, mutate } = useSWR('/access-logs/my', fetcher, { refreshInterval: 10000 });
  
  const logs = (rawLogs || []).slice(0, 5).map((l: any) => ({
    id: l._id || l.id,
    time: new Date(l.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    date: new Date(l.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
    zone: l.zone_name || 'Primary Gate',
    status: l.status === 'GRANTED' ? 'SUCCESS' : 'DENIED'
  }));

  const stats = [
    { 
      label: 'Số lượt vào Đã xác thực', 
      value: (rawLogs || []).filter((l: any) => l.status === 'GRANTED').length.toString().padStart(2, '0'), 
      icon: <CheckCircle2 size={18} />, 
      color: 'text-green-500' 
    },
    { 
      label: 'Số lượt Truy cập Ngoại lệ', 
      value: (rawLogs || []).filter((l: any) => l.status === 'DENIED').length.toString().padStart(2, '0'), 
      icon: <XCircle size={18} />, 
      color: 'text-red-500' 
    },
  ];

  const handleReportLost = async () => {
    try {
      setProcessing(true);
      await apiClient.post('/users/me/report-lost-card');
      setIsLostCardModalOpen(false);
      toast({
        title: 'THÀNH CÔNG',
        message: 'Thẻ vật lý của bạn đã được vô hiệu hóa trên toàn hệ thống.',
        variant: 'success'
      });
      await mutate();
    } catch (e: any) {
      toast({
        title: 'LỖI HỆ THỐNG',
        message: e?.response?.data?.message || 'Không thể liên lạc với máy chủ xác thực.',
        variant: 'error'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title={user?.full_name?.split(' ')[0] ? `${t('welcome_back' as any)}, ${user?.full_name?.split(' ')[0]}` : t('dashboard' as any)}
        description="Cổng truy cập cá nhân. Quản lý thông tin xác thực và giám sát lịch sử cấp phép của bạn."
        portalName="CỔNG NGƯỜI DÙNG"
      >
        <Link href="/user/qr-access" className="flex items-center space-x-3 h-12 bg-[#4680FF] text-white px-8 rounded-none shadow-lg shadow-blue-500/20 hover:bg-[#004AEB] transition-all">
           <QrCode size={18} />
           <span className="text-[10px] font-bold font-sans uppercase tracking-[0.2em]">Mở mã QR Động</span>
        </Link>
      </PageHeader>

      {/* Stats & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <Card key={idx} className="hover:border-[#4680FF]/30 transition-all group">
             <div className="flex items-center justify-between">
                <div className="space-y-4">
                   <div className={`w-10 h-10 bg-[#F0F4FF] rounded-none flex items-center justify-center transition-transform group-hover:scale-110 ${stat.color}`}>
                      {stat.icon}
                   </div>
                   <div>
                      <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{stat.label}</p>
                      <p className="text-3xl font-bold font-sans text-[#262626] tracking-tight mt-1">{stat.value}</p>
                   </div>
                </div>
                <div className="text-right">
                   <p className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-widest">Mã Kiểm tra</p>
                   <p className="text-[11px] font-bold text-[#BFBFBF] mt-1 italic">V2-A-{100 + idx}</p>
                </div>
             </div>
          </Card>
        ))}

        <Card className="bg-red-50/50 border-red-100/50 hover:bg-red-50 transition-all group cursor-pointer" onClick={() => setIsLostCardModalOpen(true)}>
           <div className="flex items-center justify-between h-full">
              <div className="space-y-4">
                 <div className={`w-10 h-10 rounded-none flex items-center justify-center transition-transform group-hover:scale-110 bg-red-100 text-red-600`}>
                    <ShieldAlert size={18} />
                 </div>
                 <div>
                    <p className="text-[10px] font-bold font-sans text-red-400 uppercase tracking-widest leading-none">Hành động Khẩn cấp</p>
                    <p className="text-2xl font-bold font-sans text-[#262626] tracking-tight mt-1 italic">BÁO MẤT THẺ</p>
                 </div>
              </div>
              <div className="h-16 w-px bg-red-100" />
              <div className="flex items-center justify-center pr-2">
                 <ArrowRight size={20} className="text-red-300 group-hover:translate-x-1 transition-all" />
              </div>
           </div>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
           <div className="flex items-center space-x-3">
              <History size={16} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase tracking-[0.2em] italic">Lưu trữ Truy cập Cá nhân</h3>
           </div>
           <Link href="/user/history" className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-[0.2em] flex items-center group">
              Xem Toàn bộ Lịch sử <ArrowRight size={12} className="ml-2 group-hover:translate-x-1 transition-transform" />
           </Link>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {!rawLogs ? (
             <div className="h-40 bg-white border border-[#F0F0F0] flex items-center justify-center">
                <Loader2 className="animate-spin text-[#4680FF]" size={24} />
             </div>
          ) : logs.length === 0 ? (
             <div className="h-40 bg-white border border-[#F0F0F0] flex flex-col items-center justify-center text-[#BFBFBF] space-y-4">
                <div className="w-12 h-12 bg-[#F8F9FA] flex items-center justify-center">
                   <History size={24} />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.3em]">Không có lịch sử truy cập</p>
             </div>
          ) : logs.map((log: any) => (
            <Card key={log.id} className="p-0 hover:border-[#4680FF]/10 transition-all cursor-pointer group">
               <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-6">
                     <div className={`w-12 h-12 rounded-none flex items-center justify-center transition-all ${log.status === 'SUCCESS' ? 'bg-[#F0F4FF] text-[#4680FF]' : 'bg-red-50 text-red-500'}`}>
                        <MapPin size={20} />
                     </div>
                     <div>
                        <h4 className="font-bold text-[#262626] text-sm italic uppercase tracking-tight">{log.zone}</h4>
                        <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest mt-0.5">{log.time} • {log.date}</p>
                     </div>
                  </div>
                  <div className={`flex items-center space-x-3 text-[10px] font-bold font-sans uppercase tracking-widest ${log.status === 'SUCCESS' ? 'text-green-500' : 'text-red-500'}`}>
                     <span>{log.status === 'SUCCESS' ? 'Đã xác thực' : 'Từ chối'}</span>
                     {log.status === 'SUCCESS' ? <BadgeCheck size={18} /> : <XCircle size={18} />}
                  </div>
               </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Lost Card Modal */}
      <Modal 
        isOpen={isLostCardModalOpen} 
        onClose={() => setIsLostCardModalOpen(false)}
        title="Báo mất Thẻ Vật lý"
      >
         <div className="p-8 text-center space-y-8">
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-none flex items-center justify-center mx-auto border-2 border-red-100">
               {processing ? <Loader2 size={32} className="animate-spin" /> : <UserMinus size={32} />}
            </div>
            
            <div className="space-y-2">
               <h3 className="text-xl font-bold font-sans text-[#262626] uppercase italic underline decoration-red-500/30 decoration-4 underline-offset-8">Vô hiệu hóa Thẻ RFID?</h3>
               <p className="text-xs font-medium text-[#8C8C8C] px-6 leading-relaxed">
                 Bằng việc xác nhận, thẻ RFID vật lý của bạn sẽ bị **khóa tức thì** trên toàn bộ hạ tầng. Bạn sẽ cần đến văn phòng HR để được cấp lại thẻ mới.
               </p>
            </div>

            <div className="space-y-4">
               <div className="p-4 bg-red-50/50 rounded-none flex items-center space-x-3 text-left">
                  <ShieldAlert size={20} className="text-red-500 shrink-0" />
                  <p className="text-[9px] font-bold text-red-800 uppercase tracking-tight">
                    Việc khóa khẩn cấp KHÔNG ảnh hưởng đến quyền truy cập bằng mã QR Động trên ứng dụng.
                  </p>
               </div>
               
               <button 
                 onClick={handleReportLost}
                 disabled={processing}
                 className="w-full h-14 bg-red-600 text-white rounded-none font-bold font-sans uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95 disabled:opacity-50"
               >
                  Xác nhận Khóa thẻ
               </button>
               <button 
                 onClick={() => setIsLostCardModalOpen(false)}
                 disabled={processing}
                 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest hover:text-[#262626] transition-colors"
               >
                  Hủy thao thác
               </button>
            </div>
         </div>
      </Modal>
    </div>
  );
}
