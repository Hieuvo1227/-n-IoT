'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  Search, 
  Filter, 
  Clock, 
  MapPin, 
  MoreHorizontal,
  ChevronRight,
  ShieldCheck,
  ShieldX,
  History
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/shared/Card';
import { Table } from '@/components/shared/Table';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { useToast } from '@/components/shared/Toast';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

interface SecurityAlert {
  _id: string;
  alert_type: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  status: 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_ALARM' | 'ESCALATED';
  message: string;
  description?: string;
  device_id: string;
  resolution_note?: string;
  resolved_at?: string;
  resolved_by?: string;
  createdAt: string;
  metadata?: any;
  snapshot_url?: string;
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function AlertsPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionStatus, setResolutionStatus] = useState<'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_ALARM' | 'ESCALATED'>('RESOLVED');
  const [resolutionNote, setResolutionNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, error, mutate, isLoading } = useSWR(`/alerts?page=${page}&limit=5`, fetcher, {
    refreshInterval: 5000 // Poll every 5s for security urgency
  });

  const alerts = data?.items || [];
  const totalPages = data?.pages || 1;

  const handleResolveClick = (alert: SecurityAlert) => {
    setSelectedAlert(alert);
    setIsResolveModalOpen(true);
    setResolutionStatus('RESOLVED');
    setResolutionNote('');
  };

  const submitResolution = async () => {
    if (!selectedAlert) return;
    
    // ── Optimistic UI ─────────────────────────────────────────────
    // 1. Snapshot current data for rollback
    const previousData = data;
    
    // 2. Immediately update the local cache (before API call)
    mutate(
      (current: any) => {
        if (!current?.items) return current;
        return {
          ...current,
          items: current.items.map((a: SecurityAlert) =>
            a._id === selectedAlert._id
              ? { ...a, status: resolutionStatus, resolution_note: resolutionNote }
              : a
          ),
        };
      },
      { revalidate: false } // do NOT revalidate yet — stay optimistic
    );

    setIsResolveModalOpen(false); // Close modal immediately for snappy UX

    try {
      setIsSubmitting(true);
      await apiClient.patch(`/alerts/${selectedAlert._id}/resolve`, {
        status: resolutionStatus,
        resolution_note: resolutionNote
      });
      
      toast({
        title: t('success' as any),
        message: t('alert_resolved_msg' as any).replace('{type}', selectedAlert.alert_type),
        variant: 'success'
      });
      
      mutate(); // Now revalidate from server to confirm
    } catch (e) {
      // ── Rollback on failure ───────────────────────────────────────
      mutate(previousData, { revalidate: false });
      setIsResolveModalOpen(true); // Re-open modal so user can retry
      toast({
        title: t('error' as any),
        message: t('update_failed_msg' as any),
        variant: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcknowledgeClick = async (alert: SecurityAlert) => {
    const previousData = data;
    mutate(
      (current: any) => {
        if (!current?.items) return current;
        return {
          ...current,
          items: current.items.map((a: SecurityAlert) =>
            a._id === alert._id ? { ...a, status: 'ACKNOWLEDGED' } : a
          ),
        };
      },
      { revalidate: false }
    );

    try {
      await apiClient.patch(`/alerts/${alert._id}/resolve`, {
        status: 'ACKNOWLEDGED',
        resolution_note: 'Bảo vệ đã nhận thông tin và đang tiến hành kiểm tra.'
      });
      toast({
        title: t('acknowledged' as any),
        message: t('acknowledgment_msg' as any).replace('{type}', alert.alert_type),
        variant: 'success'
      });
      mutate();
    } catch (e) {
      mutate(previousData, { revalidate: false });
      toast({
        title: 'LỖI MẠNG',
        message: 'Không thể tiếp nhận sự cố.',
        variant: 'error'
      });
    }
  };


  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW': return <Badge variant="danger" className="animate-pulse">{t('new' as any)}</Badge>;
      case 'ACKNOWLEDGED': return <Badge variant="warning">{t('watching' as any)}</Badge>;
      case 'RESOLVED': return <Badge variant="success">{t('resolved' as any)}</Badge>;
      case 'FALSE_ALARM': return <Badge variant="neutral" className="text-gray-400">{t('false_alarm' as any)}</Badge>;
      case 'ESCALATED': return <Badge variant="warning" className="bg-orange-500 text-white border-none">{t('escalated' as any)}</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const columns = [
    {
      header: 'Thời gian',
      accessor: (alert: SecurityAlert) => (
        <div className="flex flex-col">
          <span className="font-bold text-[#262626]">{new Date(alert.createdAt).toLocaleTimeString()}</span>
          <span className="text-[10px] text-gray-400 font-medium">{new Date(alert.createdAt).toLocaleDateString()}</span>
        </div>
      )
    },
    {
      header: 'Loại sự cố',
      accessor: (alert: SecurityAlert) => (
        <div className="flex items-center space-x-3">
          <div className={`p-2 ${alert.severity === 'CRITICAL' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'} rounded-none border border-current opacity-70`}>
            <ShieldAlert size={14} />
          </div>
          <div>
            <p className="font-bold text-[13px] tracking-tight text-[#262626] uppercase">{alert.alert_type.replace(/_/g, ' ')}</p>
            <p className="text-[10px] text-gray-500 font-medium truncate max-w-[200px]">{alert.message}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Mức độ',
      accessor: (alert: SecurityAlert) => (
        <Badge variant={alert.severity === 'CRITICAL' ? 'danger' : alert.severity === 'WARNING' ? 'warning' : 'neutral'}>
          {alert.severity === 'CRITICAL' ? t('critical' as any) : alert.severity === 'WARNING' ? t('warning' as any) : t('info' as any)}
        </Badge>
      )
    },
    {
      header: 'Trạng thái',
      accessor: (alert: SecurityAlert) => getStatusBadge(alert.status)
    },
    {
      header: 'Vị trí',
      accessor: (alert: SecurityAlert) => (
        <div className="flex items-center text-gray-500 font-medium">
          <MapPin size={12} className="mr-1.5 text-[#4680FF]" />
          <span className="text-xs">{alert.metadata?.zone_name || alert.device_id}</span>
        </div>
      )
    },
    {
      header: 'Thao tác',
      accessor: (alert: SecurityAlert) => (
        <div className="flex items-center space-x-2">
          {alert.status === 'NEW' && (
            <Button 
                variant="primary" 
                size="sm" 
                className="h-8 text-[10px] font-black uppercase tracking-widest bg-amber-500 hover:bg-amber-600 text-white rounded-none border-none"
                onClick={(e) => { e.stopPropagation(); handleAcknowledgeClick(alert); }}
            >
              {t('acknowledge' as any)}
            </Button>
          )}

          {(alert.status === 'NEW' || alert.status === 'ACKNOWLEDGED') && (
            <Button 
                variant="secondary" 
                size="sm" 
                className="h-8 text-[10px] font-black uppercase tracking-widest border-red-600 text-red-600 hover:bg-red-50 rounded-none"
                onClick={(e) => { e.stopPropagation(); handleResolveClick(alert); }}
            >
              {t('resolve' as any)}
            </Button>
          )}

          {(alert.status === 'RESOLVED' || alert.status === 'FALSE_ALARM' || alert.status === 'ESCALATED') && (
            <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 text-[10px] font-bold uppercase tracking-widest text-[#8C8C8C] rounded-none"
                onClick={(e) => { 
                   e.stopPropagation();
                   setSelectedAlert(alert);
                   setIsResolveModalOpen(true);
                }}
            >
              {t('details' as any)}
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-20">
      <PageHeader               title={t('security_alerts' as any)}
               description={t('security_alerts_desc' as any)}
               portalName={t('security_portal' as any)}
      />

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="hover:border-red-500/20 transition-all border-l-4 border-l-red-600 rounded-none h-24 flex flex-col justify-center">
          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('new_alerts_24h' as any) || 'NEW ALERTS (24H)'}</p>
          <div className="flex items-end justify-between mt-1">
            <h3 className="text-2xl font-black font-display text-red-600">{alerts.filter((a: SecurityAlert) => a.status === 'NEW').length}</h3>
            <ShieldAlert size={20} className="text-red-500 opacity-20" />
          </div>
        </Card>
        <Card className="hover:border-amber-500/20 transition-all border-l-4 border-l-amber-500 rounded-none h-24 flex flex-col justify-center">
          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('watching' as any)}</p>
          <div className="flex items-end justify-between mt-1">
            <h3 className="text-2xl font-black font-display text-amber-500">{alerts.filter((a: SecurityAlert) => a.status === 'ACKNOWLEDGED').length}</h3>
            <Clock size={20} className="text-amber-500 opacity-20" />
          </div>
        </Card>
        <Card className="hover:border-emerald-500/20 transition-all border-l-4 border-l-emerald-500 rounded-none h-24 flex flex-col justify-center">
          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('resolved_today' as any) || 'RESOLVED TODAY'}</p>
          <div className="flex items-end justify-between mt-1">
            <h3 className="text-2xl font-black font-display text-emerald-600">{alerts.filter((a: SecurityAlert) => a.status === 'RESOLVED').length}</h3>
            <CheckCircle2 size={20} className="text-emerald-500 opacity-20" />
          </div>
        </Card>
        <Card className="hover:border-[#4680FF]/20 transition-all border-l-4 border-l-[#4680FF] rounded-none h-24 flex flex-col justify-center">
          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Duyệt nhanh</p>
          <div className="flex items-center space-x-2 mt-2">
            <Button variant="secondary" size="sm" className="h-6 text-[8px] font-black uppercase tracking-widest px-2">Hôm nay</Button>
            <Button variant="ghost" size="sm" className="h-6 text-[8px] font-bold uppercase tracking-widest px-2 text-gray-400">Tất cả</Button>
          </div>
        </Card>
      </div>

      {/* Main Alerts Table */}
      <div className="bg-white rounded-none border border-[#F0F0F0] shadow-sm overflow-hidden">
          <div className="flex items-center space-x-2">
             <div className="w-1.5 h-6 bg-red-600" />
             <h3 className="text-[11px] font-black uppercase tracking-[0.2em] italic text-[#262626]">{t('operation_alert_list' as any) || 'Incident Activity Log'}</h3>
          </div>
          <div className="flex items-center space-x-3">
             <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Tìm kiếm mã thiết bị hoặc nội dung cảnh báo..." 
                  className="pl-9 pr-4 py-1.5 bg-white border border-[#E1E8ED] text-[11px] font-medium placeholder:text-gray-300 focus:outline-none focus:border-[#4680FF] w-64 rounded-none transition-all"
                />
             </div>
             <Button variant="secondary" size="sm" className="h-8 rounded-none border-[#E1E8ED] text-[#8C8C8C]">
                <Filter size={14} className="mr-2" /> Lọc
             </Button>
          </div>
        
        <Table columns={columns} data={alerts} isLoading={isLoading} />

        {/* Pagination (Simplified) */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-[#F0F0F0] flex items-center justify-between bg-white text-[11px] font-bold uppercase tracking-widest text-[#8C8C8C]">
            <span>Trang {page} / {totalPages}</span>
            <div className="flex items-center space-x-2">
              <Button 
                variant="secondary" 
                size="sm" 
                className="h-7 px-3 rounded-none"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Trước
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                className="h-7 px-3 rounded-none"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Resolution Modal */}
      <Modal
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        title={selectedAlert?.status === 'RESOLVED' || selectedAlert?.status === 'FALSE_ALARM' || selectedAlert?.status === 'ESCALATED' ? 'CHI TIẾT XỬ LÝ SỰ CỐ' : 'XỬ LÝ CẢNH BÁO AN NINH'}
        footer={
          selectedAlert?.status === 'NEW' || selectedAlert?.status === 'ACKNOWLEDGED' ? (
            <div className="flex items-center space-x-3 w-full">
              <Button variant="ghost" onClick={() => setIsResolveModalOpen(false)} className="flex-1 rounded-none uppercase text-[11px] font-bold">Hủy</Button>
              <Button 
                onClick={submitResolution} 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-none uppercase text-[11px] font-black tracking-widest"
                isLoading={isSubmitting}
              >
                Xác nhận Xử lý
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setIsResolveModalOpen(false)} className="w-full rounded-none uppercase text-[11px] font-bold border-gray-200">Đóng</Button>
          )
        }
      >
        {selectedAlert && (
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 border border-[#F0F0F0] relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-2 opacity-5 group-hover:scale-110 transition-transform">
                  <ShieldAlert size={80} />
               </div>
               <div className="relative z-10 space-y-4">
                  <div className="flex items-start justify-between">
                     <div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Loại sự cố</p>
                        <h4 className="text-base font-black text-[#262626] uppercase tracking-tight">{selectedAlert.alert_type.replace(/_/g, ' ')}</h4>
                     </div>
                     <Badge variant={selectedAlert.severity === 'CRITICAL' ? 'danger' : 'warning'}>{selectedAlert.severity === 'CRITICAL' ? 'NGHIÊM TRỌNG' : 'CẢNH BÁO'}</Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Thời gian</p>
                        <div className="flex items-center text-xs font-bold text-[#595959]">
                           <Clock size={12} className="mr-1.5 opacity-50" />
                          {new Date(selectedAlert.createdAt).toLocaleString()}
                        </div>
                     </div>
                     <div>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Vị trí</p>
                        <div className="flex items-center text-xs font-bold text-[#595959]">
                           <MapPin size={12} className="mr-1.5 opacity-50 text-blue-500" />
                           {selectedAlert.metadata?.zone_name || selectedAlert.device_id}
                        </div>
                     </div>
                  </div>

                  <div>
                     <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-4">Lọc theo mức độ</span>
                     <p className="text-xs text-[#595959] leading-relaxed italic border-l-2 border-gray-200 pl-3">{selectedAlert.description || selectedAlert.message}</p>
                  </div>
               </div>
            </div>

            {selectedAlert.snapshot_url && (
              <div className="space-y-2">
                 <p className="text-[10px] font-black text-[#262626] uppercase tracking-widest flex items-center">
                   <ShieldAlert size={14} className="mr-2 text-red-500" /> Bằng chứng Camera (Snapshot)
                 </p>
                 <div className="relative aspect-video bg-black border border-gray-200 overflow-hidden group">
                    <img 
                      src={selectedAlert.snapshot_url} 
                      alt="Security Alert Snapshot" 
                      className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute top-0 right-0 p-3 flex flex-col items-end">
                       <span className="px-2 py-1 bg-black/60 text-white text-[8px] font-mono tracking-tighter backdrop-blur-sm">CAM_04_NORTH_ENTRANCE</span>
                       <span className="px-2 py-1 bg-red-600 text-white text-[8px] font-black uppercase tracking-widest mt-1">EVIDENCE: {selectedAlert._id.slice(-6).toUpperCase()}</span>
                    </div>
                    <div className="absolute bottom-0 left-0 p-3 blur-xs opacity-50 bg-black/40 w-full text-[8px] text-white font-mono">
                      LAT: 10.762622 / LONG: 106.660172 — ISO 800 f/1.8 1/120s
                    </div>
                 </div>
              </div>
            )}

            {selectedAlert.status === 'NEW' || selectedAlert.status === 'ACKNOWLEDGED' ? (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 border border-gray-100 space-y-4">
                  <div>
                     <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Cập nhật Trạng thái</label>
                     <div className="grid grid-cols-2 gap-2">
                        {['RESOLVED', 'FALSE_ALARM', 'ESCALATED', 'ACKNOWLEDGED'].map(s => (
                           <button
                              key={s}
                              onClick={() => setResolutionStatus(s as any)}
                              className={`h-10 text-[9px] font-bold uppercase tracking-widest border transition-all ${resolutionStatus === s ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'}`}
                           >
                              {s === 'RESOLVED' ? 'ĐÃ XỬ LÝ' : s === 'FALSE_ALARM' ? 'BÁO GIẢ' : s === 'ACKNOWLEDGED' ? 'THEO DÕI' : 'CHUYỂN CẤP'}
                           </button>
                        ))}
                     </div>
                  </div>
                  <div>
                     <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Ghi chú Xử lý (Bắt buộc)</label>
                     <textarea 
                        value={resolutionNote}
                        onChange={(e) => setResolutionNote(e.target.value)}
                        placeholder="Nhập chi tiết biện pháp đã thực hiện..."
                        className="w-full h-24 bg-white border border-gray-200 rounded-none p-3 text-xs font-medium focus:outline-none focus:border-gray-900 transition-all resize-none"
                     />
                  </div>
               </div>
              </div>
            ) : (
              <div className="space-y-4 pt-4 border-t border-[#F0F0F0]">
                 <div className="flex items-center space-x-3 text-[10px] font-black uppercase tracking-widest text-[#262626]">
                    <History size={16} className="text-[#4680FF]" /> 
                    <span>Tiếp nhận</span>
                 </div>
                 
                 <div className="space-y-4 pl-4 border-l-2 border-gray-100 py-1">
                    <div>
                       <p className="text-[9px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">Kết quả</p>
                       <div className="flex items-center">
                          {getStatusBadge(selectedAlert.status)}
                          <span className="text-[10px] text-gray-400 ml-3 italic">Lúc {new Date(selectedAlert.resolved_at!).toLocaleString()}</span>
                       </div>
                    </div>
                    <div>
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center"><History size={12} className="mr-2" /> Hoạt động An ninh trong ca</p>
               <p className="text-[10px] text-gray-400 font-medium leading-relaxed mt-2 italic px-4">
                 Dữ liệu được làm mới tự động mỗi 5 giây để đảm bảo phản ứng tức thì. 
               </p>     </div>
                 </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
