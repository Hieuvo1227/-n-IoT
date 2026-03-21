'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { 
  History, ShieldCheck, ClipboardCheck, Clock, CheckCircle2, AlertTriangle, Users, MapPin, Key
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/shared/Card';
import { Table } from '@/components/shared/Table';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { useToast } from '@/components/shared/Toast';
import apiClient from '@/lib/api-client';
import { useAuth } from '@/modules/auth/AuthContext';

interface ShiftStat {
  shift_start: string;
  shift_end: string;
  stats: {
    total_access: number;
    total_alerts: number;
    unresolved_alerts: number;
  };
}

interface ShiftLog {
  _id: string;
  handover_by_id: string;
  handover_by_name: string;
  takeover_by_id?: string;
  takeover_by_name?: string;
  shift_start: string;
  shift_end: string;
  stats: {
    total_access: number;
    total_alerts: number;
    unresolved_alerts: number;
  };
  equipment_status: string;
  handover_notes?: string;
  status: 'PENDING_TAKEOVER' | 'COMPLETED';
  takeover_at?: string;
  createdAt: string;
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function ShiftsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Modals state
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [isTakeoverModalOpen, setIsTakeoverModalOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<ShiftLog | null>(null);
  
  // Form State
  const [equipmentStatus, setEquipmentStatus] = useState('ĐẦY ĐỦ THIẾT BỊ (Bộ đàm, Thẻ Master, Chìa khóa Cơ)');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data Fetching
  const { data: statsData, mutate: mutateStats } = useSWR<ShiftStat>('/shifts/stats', fetcher);
  const { data: historyData, mutate: mutateHistory } = useSWR('/shifts?page=1&limit=20', fetcher, { refreshInterval: 10000 });

  const shifts: ShiftLog[] = historyData?.items || [];
  const pendingShift = shifts.find(s => s.status === 'PENDING_TAKEOVER');

  // Actions
  const handleCreateHandover = async () => {
    try {
      setIsSubmitting(true);
      await apiClient.post('/shifts/handover', {
        equipment_status: equipmentStatus,
        handover_notes: handoverNotes
      });
      toast({ title: 'ĐÃ CHỐT CA', message: 'Ca trực đã chốt. Đang chờ người tiếp theo nhận ca.', variant: 'success' });
      setIsHandoverModalOpen(false);
      setHandoverNotes('');
      mutateHistory();
      mutateStats();
    } catch (error: any) {
      toast({ title: 'LỖI CHỐT CA', message: error.response?.data?.message || 'Không thể chốt ca', variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTakeover = async () => {
    if (!pendingShift) return;
    try {
      setIsSubmitting(true);
      await apiClient.patch(`/shifts/${pendingShift._id}/takeover`);
      toast({ title: 'ĐÃ NHẬN CA', message: 'Bạn đã tiếp nhận ca trực an ninh thành công.', variant: 'success' });
      setIsTakeoverModalOpen(false);
      mutateHistory();
      mutateStats();
    } catch (error: any) {
      toast({ title: 'LỖI NHẬN CA', message: error.response?.data?.message || 'Không thể nhận ca', variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      header: 'Thời gian Phụ trách',
      accessor: (shift: ShiftLog) => (
        <div className="flex flex-col space-y-1">
           <span className="font-bold text-[#262626] text-xs">Từ: {new Date(shift.shift_start).toLocaleString()}</span>
           <span className="font-bold text-gray-500 text-xs flex items-center">
              <Key size={10} className="mr-1 text-[#4680FF]" /> 
              Tới: {shift.status === 'COMPLETED' ? new Date(shift.shift_end).toLocaleString() : 'ĐANG CHỜ NHẬN'}
           </span>
        </div>
      )
    },
    {
      header: 'Người Giao ca',
      accessor: (shift: ShiftLog) => (
        <div className="flex items-center space-x-2 text-sm font-semibold text-[#262626]">
          <div className="w-6 h-6 bg-red-50 text-red-600 rounded-none border border-red-200 flex items-center justify-center text-[10px] tracking-tighter">SEC</div>
          <span>{shift.handover_by_name}</span>
        </div>
      )
    },
    {
      header: 'Thống kê Data',
      accessor: (shift: ShiftLog) => (
        <div className="flex space-x-3">
           <Badge variant="neutral" className="border-gray-300 text-gray-600">
             <Users size={10} className="mr-1" /> {shift.stats.total_access}
           </Badge>
           <Badge variant={shift.stats.unresolved_alerts > 0 ? 'danger' : 'success'}>
             <AlertTriangle size={10} className="mr-1" /> {shift.stats.unresolved_alerts} Tồn đọng
           </Badge>
        </div>
      )
    },
    {
      header: 'Người Nhận ca',
      accessor: (shift: ShiftLog) => shift.takeover_by_name ? (
        <div className="flex items-center space-x-2 text-sm font-semibold text-emerald-700">
          <div className="w-6 h-6 bg-emerald-50 rounded-none border border-emerald-200 flex items-center justify-center text-[10px] tracking-tighter">SEC</div>
          <span>{shift.takeover_by_name}</span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-xs font-medium">Chưa có ai nhận bàn giao</span>
      )
    },
    {
      header: 'Trạng thái',
      accessor: (shift: ShiftLog) => shift.status === 'COMPLETED' 
        ? <Badge variant="success"><CheckCircle2 size={10} className="mr-1"/> HOÀN TẤT</Badge> 
        : <Badge variant="warning" className="animate-pulse"><Clock size={10} className="mr-1"/> ĐANG CHỜ</Badge>
    },
    {
      header: 'Thao tác',
      accessor: (shift: ShiftLog) => (
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-8 text-[10px] font-bold uppercase tracking-widest text-[#4680FF]"
          onClick={() => {
            setSelectedShift(shift);
          }}
        >
          Biên bản
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-20">
      <PageHeader 
        title="Bàn giao Ca Trực"
        description="Đóng gói lịch sử an ninh và chuyển giao tài sản cho ca trực tiếp theo."
        portalName="AN NINH"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PANEL TRÁI: Dành cho Cán bộ Đang Trực (Muốn nghỉ ca) */}
        <Card className="rounded-none border-t-4 border-t-red-600 relative overflow-hidden group hover:border-[#F0F0F0] transition-colors p-6 shadow-sm">
           <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
             <ClipboardCheck size={120} />
           </div>
           
           <div className="relative z-10">
             <div className="flex items-center space-x-2 mb-6">
                <div className="w-2 h-6 bg-red-600"></div>
                <h3 className="font-black text-lg tracking-tight uppercase text-[#262626]">Thống kê Ca hiện tại</h3>
             </div>

             {statsData ? (
               <div className="space-y-6">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 border border-gray-100 p-4">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Tổng Lượt Truy cập</p>
                       <p className="text-2xl font-black text-[#262626]">{statsData.stats.total_access}</p>
                    </div>
                    <div className="bg-gray-50 border border-gray-100 p-4">
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Sự cố An ninh</p>
                       <p className="text-2xl font-black text-red-600">{statsData.stats.total_alerts}</p>
                    </div>
                 </div>
                 <div className="bg-amber-50 border border-amber-100 p-4">
                    <div className="flex items-center justify-between">
                       <div>
                          <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Cảnh báo chưa xử lý</p>
                          <p className="text-2xl font-black text-amber-700">{statsData.stats.unresolved_alerts}</p>
                       </div>
                       <AlertTriangle size={32} className="text-amber-500 opacity-20" />
                    </div>
                 </div>
                 
                 <div className="space-y-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                       <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Thời gian Trực</span>
                       <span className="text-xs font-black text-[#262626] font-mono">{new Date(statsData.shift_start).toLocaleTimeString()} - NOW</span>
                    </div>
                 </div>

                 <Button 
                   onClick={() => setIsHandoverModalOpen(true)}
                   disabled={!!pendingShift || statsData.stats.unresolved_alerts > 0}
                   className="w-full h-12 rounded-none bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-[0.2em] text-xs shadow-md shadow-red-500/20"
                 >
                   {pendingShift ? 'CA TRỰC ĐÃ CHỐT - ĐANG CHỜ' : (statsData.stats.unresolved_alerts > 0 ? 'XỬ LÝ HẾT CẢNH BÁO ĐỂ CHỐT' : 'CHỐT CA VÀ LẬP BIÊN BẢN')}
                 </Button>
               </div>
             ) : (
               <div className="animate-pulse h-32 bg-gray-100 w-full" />
             )}
           </div>
        </Card>

        {/* PANEL PHẢI: Dành cho Cán bộ Nhận Ca (Mới đến) */}
        <Card className={`rounded-none border-t-4 border-t-emerald-500 relative overflow-hidden p-6 shadow-sm ${pendingShift ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}>
           <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
             <ShieldCheck size={120} />
           </div>
           
           <div className="relative z-10 flex flex-col h-full">
             <div className="flex items-center space-x-2 mb-6">
                <div className="w-2 h-6 bg-emerald-500"></div>
                 <h3 className="font-black text-lg tracking-tight uppercase text-[#262626]">Nhận Bàn Giao Ca</h3>
             </div>

             {pendingShift ? (
               <div className="space-y-4 flex-1 flex flex-col justify-center">
                 <div className="bg-emerald-50 border border-emerald-200 p-4 text-center">
                    <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2">Đang có ca chờ bàn giao</p>
                    <h4 className="text-lg font-black text-emerald-900 border-b border-emerald-200/50 pb-2 mb-2">Người giao: {pendingShift.handover_by_name}</h4>
                    <p className="text-xs text-emerald-700 font-medium">Bạn có trọng trách tiếp quản hệ thống từ thời điểm này.</p>
                 </div>
                 <Button 
                   onClick={() => setIsTakeoverModalOpen(true)}
                   className="w-full h-12 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-[0.2em] text-xs shadow-md shadow-emerald-500/20 mt-auto"
                 >
                   XÁC NHẬN TIẾP QUẢN
                 </Button>
               </div>
             ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-4 py-8">
                 <CheckCircle2 size={48} className="opacity-20" />
                 <p className="text-xs font-bold uppercase tracking-widest text-center px-8">Hệ thống đang hoạt động ổn định. Chưa có ai yêu cầu chốt ca.</p>
               </div>
             )}
           </div>
        </Card>
      </div>

      <div className="bg-white rounded-none border border-[#F0F0F0] shadow-sm overflow-hidden mt-8">
        <div className="px-6 py-4 border-b border-[#F0F0F0] flex items-center space-x-2 bg-gray-50/30">
           <History size={16} className="text-[#8C8C8C]" />
           <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[#262626]">Lịch sử Biên Bản Bàn Giao</h3>
        </div>
        <Table columns={columns} data={shifts} />
      </div>


      {/* MODAL: CHỐT CA */}
      <Modal
        isOpen={isHandoverModalOpen}
        onClose={() => setIsHandoverModalOpen(false)}
        title="BIÊN BẢN BÀN GIAO CA TRỰC"
        footer={
          <div className="flex w-full space-x-3">
             <Button variant="ghost" className="flex-1 rounded-none uppercase text-xs font-bold" onClick={() => setIsHandoverModalOpen(false)}>Hủy</Button>
             <Button isLoading={isSubmitting} onClick={handleCreateHandover} className="flex-[2] rounded-none uppercase text-xs font-black tracking-widest bg-red-600 text-white hover:bg-red-700">Chốt Tình Hình</Button>
          </div>
        }
      >
        <div className="space-y-6">
          <div className="bg-red-50 text-red-800 p-4 border-l-4 border-red-600 font-medium text-xs leading-relaxed">
            Hành động này sẽ tạo biên bản chốt các số liệu hệ thống tính đến giây phút hiện tại. Ca trực sẽ được treo cho tới khi nhân viên tiếp theo xác nhận.
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-[#262626] tracking-widest">Tình trạng Tài sản / Thiết bị</label>
            <textarea 
              value={equipmentStatus}
              onChange={(e) => setEquipmentStatus(e.target.value)}
              className="w-full h-20 p-3 bg-white border border-gray-300 text-xs rounded-none focus:outline-none focus:border-red-600 resize-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-[#262626] tracking-widest">Ghi chú sự cố cho ca sau (Tùy chọn)</label>
            <textarea 
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="VD: Tuần tra thấy hành lang cánh B bị bóng đèn chớp..."
              className="w-full h-24 p-3 bg-white border border-gray-300 text-xs rounded-none focus:outline-none focus:border-red-600 resize-none"
            />
          </div>
        </div>
      </Modal>

      {/* MODAL: NHẬN CA */}
      <Modal
        isOpen={isTakeoverModalOpen}
        onClose={() => setIsTakeoverModalOpen(false)}
        title="KÝ NHẬN BÀN GIAO QUYỀN ĐIỀU HÀNH"
        footer={
          <div className="flex w-full space-x-3">
             <Button variant="ghost" className="flex-1 rounded-none uppercase text-xs font-bold" onClick={() => setIsTakeoverModalOpen(false)}>Hủy</Button>
             <Button isLoading={isSubmitting} onClick={handleTakeover} className="flex-[2] rounded-none uppercase text-xs font-black tracking-widest bg-emerald-600 text-white hover:bg-emerald-700">Ký Nhận & Tiếp Quản</Button>
          </div>
        }
      >
        {pendingShift && (
          <div className="space-y-4">
             <p className="text-xs font-medium text-[#595959] leading-relaxed">Bạn, <strong className="text-[#262626]">{user?.full_name}</strong>, đang xác nhận quyền tiếp quản hệ thống an ninh từ thời điểm này.</p>
             <h3 className="text-xl font-black text-[#262626] uppercase italic text-center">Tiếp nhận Ca trực</h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center mt-2 leading-relaxed">
               Bạn đang chuẩn bị nhận diện quyền kiểm soát hệ thống từ <span className="text-emerald-600">{pendingShift?.handover_by_name}</span>. 
               Hành động này sẽ ghi nhận bạn là người chịu trách nhiệm an ninh hiện tại.
            </p>
          </div>
        )}
      </Modal>

    </div>
  );
}
