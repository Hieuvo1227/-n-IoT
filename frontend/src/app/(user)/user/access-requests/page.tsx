'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { 
  ShieldCheck, 
  Plus, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Search,
  ChevronRight,
  ShieldQuestion,
  Info
} from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { RequestModal } from './components/RequestModal';
import { Skeleton } from '@/components/shared/Skeleton';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function UserAccessRequestsPage() {
  const { data: requests, error, isLoading, mutate } = useSWR('/access-requests/me', fetcher);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="flex items-center px-2 py-1 bg-amber-50 text-amber-600 text-[9px] font-bold uppercase tracking-wider border border-amber-200"><Clock size={10} className="mr-1" /> ĐANG CHỜ PHÊ DUYỆT</span>;
      case 'APPROVED':
        return <span className="flex items-center px-2 py-1 bg-green-50 text-green-600 text-[9px] font-bold uppercase tracking-wider border border-green-200"><CheckCircle2 size={10} className="mr-1" /> ĐÃ PHÊ DUYỆT</span>;
      case 'REJECTED':
        return <span className="flex items-center px-2 py-1 bg-rose-50 text-rose-600 text-[9px] font-bold uppercase tracking-wider border border-rose-200"><XCircle size={10} className="mr-1" /> ĐÃ TỪ CHỐI</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title="YÊU CẦU QUYỀN TRUY CẬP CƠ SỞ"
        description="Gửi yêu cầu truy cập các khu vực hạn chế và theo dõi tiến độ phê duyệt."
      >
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus size={16} className="mr-2" /> GỬI YÊU CẦU MỚI
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6">
        <Card title="DANH SÁCH YÊU CẦU CỦA BẠN" className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Khu vực</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Lý do</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Trạng thái</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Ngày gửi</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Ghi chú Admin</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [1, 2, 3].map(i => (
                    <tr key={i} className="border-b border-[#F0F0F0]">
                      <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-40" /></td>
                    </tr>
                  ))
                ) : requests?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center justify-center space-y-4 opacity-40">
                        <ShieldQuestion size={48} className="text-slate-400" />
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] font-sans">Bạn chưa có yêu cầu nào.</p>
                        <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(true)}>BẮT ĐẦU GỬI YÊU CẦU</Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  requests?.map((req: any) => (
                    <tr key={req.id} className="border-b border-[#F0F0F0] hover:bg-[#F8F9FA]/50 transition-all">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-indigo-50 text-[#4680FF] flex items-center justify-center mr-3">
                            <ShieldCheck size={14} />
                          </div>
                          <div>
                            <p className="text-xs font-bold font-sans uppercase">{req.zone?.zone_name}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{req.zone?.risk_level} ACCESS</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-600 max-w-[250px] truncate" title={req.reason}>
                        {req.reason}
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                      <td className="px-6 py-4 text-[10px] font-bold text-slate-500 font-sans uppercase">
                        {new Date(req.created_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-6 py-4 italic text-[10px] text-slate-400">
                        {req.admin_comment || '---'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Info Card */}
        <div className="bg-[#4680FF]/5 border border-[#4680FF]/10 p-6 flex items-start space-x-4">
          <Info size={20} className="text-[#4680FF] mt-1" />
          <div className="space-y-2">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#4680FF]">QUY TRÌNH PHÊ DUYỆT</h4>
            <p className="text-[11px] font-medium text-slate-500 leading-relaxed uppercase">
              Sau khi bạn gửi yêu cầu, bộ phận quản trị sẽ xem xét hồ sơ và mục đích truy cập. 
              Nếu yêu cầu được phê duyệt, bạn sẽ tự động được cấp quyền truy cập vào khu vực đó ngay lập tức.
            </p>
          </div>
        </div>
      </div>

      <RequestModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => {
          setIsModalOpen(false);
          mutate();
        }}
      />
    </div>
  );
}
