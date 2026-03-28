'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Search,
  User,
  MapPin,
  MessageSquare,
  AlertTriangle,
  Loader2,
  Check,
  X,
  Ghost
} from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { Skeleton } from '@/components/shared/Skeleton';
import { useToast } from '@/components/shared/Toast';
import { Modal } from '@/components/shared/Modal';
import { FormField } from '@/components/shared/FormPrimitives';
import { Pagination } from '@/components/shared/Pagination';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function AdminAccessRequestsPage() {
  const { toast } = useToast();
  const { data: requests, isLoading, mutate } = useSWR('/access-requests', fetcher);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [decisionModal, setDecisionModal] = useState<{ id: string, status: 'APPROVED' | 'REJECTED' } | null>(null);
  const [adminComment, setAdminComment] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  const handleAction = async () => {
    if (!decisionModal) return;

    setProcessingId(decisionModal.id);
    try {
      await apiClient.patch(`/access-requests/${decisionModal.id}/status`, {
        status: decisionModal.status,
        admin_comment: adminComment,
      });
      
      toast({
        title: 'XỬ LÝ THÀNH CÔNG',
        message: `Yêu cầu đã được ${decisionModal.status === 'APPROVED' ? 'PHÊ DUYỆT' : 'TỪ CHỐI'}.`,
        variant: 'success'
      });
      
      setDecisionModal(null);
      setAdminComment('');
      mutate();
    } catch (error: any) {
      toast({
        title: 'LỖI XỬ LÝ',
        message: error.response?.data?.message || 'Không thể cập nhật trạng thái.',
        variant: 'error'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="flex items-center px-2 py-1 bg-amber-50 text-amber-600 text-[9px] font-bold uppercase tracking-wider border border-amber-200"><Clock size={10} className="mr-1" /> CHỜ DUYỆT</span>;
      case 'APPROVED':
        return <span className="flex items-center px-2 py-1 bg-green-50 text-green-600 text-[9px] font-bold uppercase tracking-wider border border-green-200"><CheckCircle2 size={10} className="mr-1" /> ĐÃ DUYỆT</span>;
      case 'REJECTED':
        return <span className="flex items-center px-2 py-1 bg-rose-50 text-rose-600 text-[9px] font-bold uppercase tracking-wider border border-rose-200"><XCircle size={10} className="mr-1" /> TỪ CHỐI</span>;
      default:
        return null;
    }
  };

  const totalPages = Math.ceil((requests?.length || 0) / ITEMS_PER_PAGE);
  const currentRequests = requests?.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title="QUẢN LÝ YÊU CẦU TRUY CẬP"
        description="Phê duyệt hoặc từ chối các yêu cầu quyền truy cập cơ sở từ nhân sự."
      />

      <div className="grid grid-cols-1 gap-6">
        <Card title="DANH SÁCH YÊU CẦU ĐANG CHỜ PHÊ DUYỆT" className="p-0 overflow-hidden border border-[#E8E8E8] bg-transparent rounded-xl shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Nhân sự</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Khu vực yêu cầu</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Lý do & Thời gian</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Trạng thái</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={i} className="border-b border-[#F0F0F0]">
                      <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-40" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-2 w-20" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-8 w-24 ml-auto" /></td>
                    </tr>
                  ))
                ) : requests?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-24 text-center">
                      <div className="flex flex-col items-center justify-center space-y-6">
                         <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                            <Ghost size={40} strokeWidth={1.5} />
                         </div>
                         <div className="text-center space-y-2">
                            <p className="text-sm font-black text-[#262626] uppercase tracking-widest">Không có Dữ liệu</p>
                            <p className="text-[11px] font-bold text-[#8C8C8C] max-w-sm mx-auto uppercase tracking-wider leading-relaxed">Không có yêu cầu nào cần xử lý.</p>
                         </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentRequests.map((req: any) => (
                    <tr key={req.id} className="border-b border-[#F0F0F0] hover:bg-[#F8F9FA]/50 transition-all">
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className={`w-8 h-8 ${req.user ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600'} flex items-center justify-center mr-3 font-bold text-xs`}>
                            {req.user?.full_name?.charAt(0) || req.guest_name?.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="text-xs font-bold font-sans uppercase">
                              {req.user ? req.user.full_name : req.guest_name}
                              {!req.user && <span className="ml-2 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[8px] rounded">GUEST</span>}
                            </p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                              {req.user ? (req.user.employee_code || 'ID: ' + req.user.id.slice(0,8)) : (req.guest_email || 'NO EMAIL')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-xs font-bold text-slate-600">
                          <MapPin size={12} className="mr-2 text-indigo-500" />
                          <span className="uppercase">{req.zone?.zone_name}</span>
                        </div>
                        <div className="mt-1 flex items-center text-[9px] font-bold font-sans tracking-widest">
                          <AlertTriangle size={10} className={req.zone?.risk_level === 'HIGH' ? 'text-rose-500 mr-1' : 'text-amber-500 mr-1'} />
                          <span className={req.zone?.risk_level === 'HIGH' ? 'text-rose-500' : 'text-amber-500'}>RỦI RO {req.zone?.risk_level}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[11px] font-medium text-slate-600 italic">"{req.reason}"</p>
                        <p className="mt-1 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          Gửi lúc: {new Date(req.created_at).toLocaleString('vi-VN')}
                        </p>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                      <td className="px-6 py-4 text-right">
                        {req.status === 'PENDING' ? (
                          <div className="flex items-center justify-end space-x-2">
                            <button 
                              onClick={() => setDecisionModal({ id: req.id, status: 'REJECTED' })}
                              className="w-8 h-8 rounded-full border border-rose-200 text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-all"
                              title="Từ chối"
                            >
                              <X size={14} />
                            </button>
                            <button 
                              onClick={() => setDecisionModal({ id: req.id, status: 'APPROVED' })}
                              className="w-8 h-8 rounded-full border border-green-200 text-green-500 hover:bg-green-50 flex items-center justify-center transition-all shadow-sm shadow-green-100"
                              title="Phê duyệt"
                            >
                              <Check size={14} />
                            </button>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 italic">
                             Bởi: {req.processed_by?.full_name || 'Hệ thống'}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && totalPages > 1 && (
            <div className="px-6 py-6 bg-[#F8F9FA] border-t border-[#F0F0F0]">
               <Pagination 
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={requests.length}
                  itemsPerPage={ITEMS_PER_PAGE}
               />
            </div>
          )}
        </Card>
      </div>

      {/* Decision Modal */}
      <Modal 
        isOpen={!!decisionModal} 
        onClose={() => setDecisionModal(null)}
        title={decisionModal?.status === 'APPROVED' ? 'PHÊ DUYỆT QUYỀN TRUY CẬP' : 'TỪ CHỐI YÊU CẦU'}
      >
        <div className="space-y-6 pt-4">
          <div className={`p-4 border ${decisionModal?.status === 'APPROVED' ? 'bg-green-50 border-green-100' : 'bg-rose-50 border-rose-100'} flex items-start space-x-3`}>
             {decisionModal?.status === 'APPROVED' ? <CheckCircle2 className="text-green-600" size={18} /> : <XCircle className="text-rose-600" size={18} />}
             <div>
                <p className={`text-xs font-bold uppercase tracking-widest ${decisionModal?.status === 'APPROVED' ? 'text-green-700' : 'text-rose-700'}`}>
                  Xác nhận hành động
                </p>
                <p className="text-[11px] font-medium text-slate-600 mt-1 leading-relaxed">
                  {decisionModal?.status === 'APPROVED' 
                    ? 'Việc phê duyệt sẽ tự động gán quyền truy cập 24/7 cho nhân sự vào khu vực này. Bạn có thể thay đổi chi tiết quyền hạn trong trang Access Rules sau.' 
                    : 'Yêu cầu sẽ bị hủy bỏ và thông báo tới nhân sự.'}
                </p>
             </div>
          </div>

          <FormField label="GHI CHÚ / PHẢN HỒI (TùY CHỌN)">
            <textarea
              className="w-full min-h-[100px] bg-[#F8F9FA] border border-[#F0F0F0] p-4 text-xs font-bold font-sans uppercase focus:ring-1 focus:ring-[#4680FF] outline-none"
              placeholder="VD: Chấp thuận cho công tác bảo trì phòng máy..."
              value={adminComment}
              onChange={(e) => setAdminComment(e.target.value)}
            />
          </FormField>

          <div className="flex justify-end space-x-3 pt-4 border-t border-[#F0F0F0]">
            <Button variant="secondary" onClick={() => setDecisionModal(null)} disabled={!!processingId}>HỦY</Button>
            <Button 
              variant={decisionModal?.status === 'APPROVED' ? 'primary' : 'danger'} 
              onClick={handleAction}
              disabled={!!processingId}
            >
              {processingId ? <Loader2 className="animate-spin mr-2" size={14} /> : (decisionModal?.status === 'APPROVED' ? <Check size={14} className="mr-2" /> : <X size={14} className="mr-2" />)}
              XÁC NHẬN
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
