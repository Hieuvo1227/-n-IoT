'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { CreditCard, ShieldX, CheckCircle2, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { useToast } from '@/components/shared/Toast';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { format } from 'date-fns';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function CredentialsTab() {
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const { data: credentials, mutate, error } = useSWR('/users/me/credentials', fetcher);
  const [loading, setLoading] = useState(false);

  const handleReportLost = async () => {
    const isConfirmed = await confirm({
      title: 'Báo mất thẻ khẩn cấp',
      message: 'Hệ thống sẽ ngay lập tức vô hiệu hóa thẻ hiện tại của bạn. Bạn sẽ cần liên hệ bộ phận HR để cấp thẻ mới. Hành động này không thể hoàn tác.',
      type: 'danger',
      confirmText: 'Báo mất ngay'
    });

    if (isConfirmed) {
      try {
        setLoading(true);
        await apiClient.post('/users/me/report-lost-card');
        await mutate();
        toast({ 
          title: 'THẺ ĐÃ BỊ KHÓA', 
          message: 'Quyền truy cập vật lý của bạn đã được đình chỉ để đảm bảo an ninh.', 
          variant: 'success' 
        });
      } catch (e: any) {
        toast({ title: 'LỖI HỆ THỐNG', message: 'Không thể báo mất thẻ lúc này.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    }
  };

  if (error) return <Card className="p-8 text-center text-red-500 capitalize">Lỗi khi tải thông tin định danh.</Card>;
  if (!credentials) return <div className="p-10 border border-[#F0F0F0] animate-pulse h-48 bg-gray-50" />;

  const activeCard = credentials.find((c: any) => c.status === 'ACTIVE');

  return (
    <Card title="Quản lý Định danh" description="Theo dõi và kiểm soát các phương thức xác thực vật lý gắn liền với tài khoản của bạn.">
      <div className="mt-10 space-y-10">
        {/* Active Card Visual */}
        {activeCard ? (
          <div className="relative group max-w-md mx-auto">
             <div className="absolute inset-0 bg-blue-600 blur-2xl opacity-10 group-hover:opacity-20 transition-opacity" />
             <div className="relative bg-[#262626] p-8 rounded-none border-b-4 border-blue-600 shadow-2xl overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                   <CreditCard size={80} className="text-white" />
                </div>
                <div className="flex justify-between items-start mb-12">
                   <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.3em]">SAMS GLOBAL CARD</p>
                      <h4 className="text-white font-black font-display tracking-widest">RFID IDENTIFIER</h4>
                   </div>
                   <CheckCircle2 size={24} className="text-emerald-400" />
                </div>
                <div className="space-y-4">
                   <p className="text-2xl font-mono text-white tracking-[0.4em] font-black">{activeCard.rfid_uid?.match(/.{1,2}/g)?.join(' ') || '**** ****'}</p>
                   <div className="flex justify-between items-end">
                      <div>
                         <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">Card Issued</p>
                         <p className="text-xs text-blue-400 font-bold">
                            {activeCard.createdAt ? format(new Date(activeCard.createdAt), 'MMM yyyy').toUpperCase() : 'N/A'}
                          </p>
                      </div>
                      <div className="text-right">
                         <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">Status</p>
                         <p className="text-xs text-emerald-400 font-bold tracking-widest uppercase">Hoạt động</p>
                      </div>
                   </div>
                </div>
             </div>

             <div className="mt-8 flex justify-center">
                <button
                  onClick={handleReportLost}
                  disabled={loading}
                  className="flex items-center space-x-2 text-[10px] font-bold text-red-500 hover:text-red-700 uppercase tracking-widest transition-colors py-2 px-4 bg-red-50 rounded-none border border-red-100"
                >
                   {loading ? <Loader2 className="animate-spin" size={14} /> : <ShieldX size={14} />}
                   <span>Báo mất thẻ khẩn cấp</span>
                </button>
             </div>
          </div>
        ) : (
          <div className="py-20 text-center bg-gray-50 border border-dashed border-gray-200">
             <AlertTriangle className="mx-auto text-amber-500 mb-4" size={32} />
             <p className="text-sm font-bold text-gray-900 uppercase tracking-tight">Tài khoản chưa có thẻ RFID được kích hoạt</p>
             <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-2">Vui lòng liên hệ bộ phận nhân sự (HR) để được cấp thẻ.</p>
          </div>
        )}

        <div className="pt-10 border-t border-[#F0F0F0]">
           <h4 className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-[0.2em] mb-4">Lịch sử thay đổi Credential</h4>
           <div className="space-y-3">
              {credentials.map((cred: any) => (
                <div key={cred.id} className="flex items-center justify-between p-4 bg-[#F8F9FA] border border-[#F0F0F0]">
                   <div className="flex items-center space-x-4">
                      <CreditCard size={16} className={cred.status === 'ACTIVE' ? 'text-blue-500' : 'text-gray-300'} />
                      <div>
                         <p className="text-[11px] font-bold text-[#262626] font-mono">{cred.rfid_uid}</p>
                          <p className="text-[9px] text-[#8C8C8C] uppercase tracking-tighter">
                            Cấp ngày: {cred.createdAt ? format(new Date(cred.createdAt), 'dd/MM/yyyy') : 'Chưa rõ'}
                          </p>
                      </div>
                   </div>
                   <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 ${cred.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-200 text-gray-500'}`}>
                      {cred.status === 'ACTIVE' ? 'Primary' : 'Revoked'}
                   </span>
                </div>
              ))}
           </div>
        </div>
      </div>
    </Card>
  );
}
