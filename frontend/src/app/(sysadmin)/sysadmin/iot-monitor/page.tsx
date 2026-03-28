'use client';

import React, { useEffect, useState } from 'react';
import { 
  Cpu, 
  Wifi, 
  Activity, 
  BadgeCheck, 
  RotateCcw,
  Zap,
  RefreshCw,
  Send,
  Loader2,
  AlertTriangle,
  Server
} from 'lucide-react';
import apiClient from '@/lib/api-client';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { io, Socket } from 'socket.io-client';
import { SendNotificationModal } from '@/components/shared/SendNotificationModal';

interface LiveEvent {
  mac: string;
  uid: string;
  timestamp: string;
  isRegistered: boolean;
  deviceName?: string;
}

interface Device {
  id: string;
  mac_address: string;
  device_name: string;
  status: 'ONLINE' | 'OFFLINE';
  last_heartbeat?: string;
  uptime?: number;
  memory_usage?: number;
  zone?: { id: string; zone_name: string };
}

const formatMac = (mac: string) => {
  const clean = mac.replace(/:/g, '').toUpperCase();
  return clean.match(/.{1,2}/g)?.join(':') || clean;
};

export default function IotMonitoringPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  
  const [devices, setDevices] = useState<Device[]>([]);
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const [isEmergencyLoading, setIsEmergencyLoading] = useState(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchDevices = async () => {
    try {
      const res = await apiClient.get('/devices?limit=100'); // Get more for stats
      setDevices(res.data.data);
    } catch (error) {
      console.error('Failed to fetch devices', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
    
    const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      withCredentials: true,
      transports: ['polling', 'websocket']
    });

    socket.on('connect', () => {
      console.log('IoT Monitor Connected');
      toast({ title: 'Live Monitor', message: 'Hệ thống giám sát đã kết nối', variant: 'success' });
    });

    socket.on('live-device-request', (data) => {
      setLiveEvents(prev => [{
        mac: data.mac,
        uid: data.uid,
        timestamp: data.timestamp,
        isRegistered: data.isRegistered,
        deviceName: data.deviceName
      }, ...prev].slice(0, 6)); // Show a bit more on dedicated page
      
      if (data.isRegistered) {
        fetchDevices();
      }
    });

    return () => { socket.disconnect(); };
  }, []);

  const handleRebootCluster = async () => {
    const isConfirmed = await confirm({
      title: t('confirm_reboot_title' as any) || 'Khởi động lại toàn bộ',
      message: t('confirm_reboot_msg' as any) || 'Bạn có chắc chắn muốn khởi động lại tất cả các nút MQTT không?',
      type: 'danger',
      confirmText: t('confirm_reboot_btn' as any) || 'Bắt đầu khởi động lại'
    });

    if (!isConfirmed) return;

    try {
      await apiClient.post('/devices/reboot-all');
      toast({
        title: t('reboot_success_title' as any) || 'Đã gửi lệnh',
        message: t('reboot_success_msg' as any) || 'Lệnh khởi động lại đã được phát sóng.',
        variant: 'success'
      });
    } catch (e: any) {
      toast({
        title: 'Lỗi',
        message: e?.response?.data?.message || 'Không thể gửi lệnh.',
        variant: 'error'
      });
    }
  };

  const handleEmergencyStop = async () => {
    const isConfirmed = await confirm({
      title: t('confirm_emergency_title' as any) || 'DỪNG KHẨN CẤP',
      message: t('confirm_emergency_msg' as any) || 'Kích hoạt phong tỏa toàn diện? Hành động này sẽ khóa tất cả các điểm truy cập.',
      type: 'danger',
      confirmText: t('confirm_emergency_btn' as any) || 'KÍCH HOẠT PHONG TỎA',
    });

    if (!isConfirmed) return;

    try {
      setIsEmergencyLoading(true);
      await apiClient.post('/access-control/lockdown');
      toast({
        title: 'BÁO ĐỘNG ĐỎ',
        message: 'Lệnh phong tỏa đã được thực thi trên toàn hệ thống.',
        variant: 'error',
      });
    } catch (e: any) {
      toast({
        title: 'Lỗi hệ thống',
        message: e?.response?.data?.message || 'Không thể thực thi lệnh khẩn cấp.',
        variant: 'error',
      });
    } finally {
      setIsEmergencyLoading(false);
    }
  };

  const handleLiftLockdown = async () => {
    const isConfirmed = await confirm({
      title: 'HỦY PHONG TỎA',
      message: 'Giải phóng hệ thống về trạng thái hoạt động bình thường?',
      type: 'info',
      confirmText: 'XÁC NHẬN GỠ BỎ',
    });

    if (!isConfirmed) return;

    try {
      setIsEmergencyLoading(true);
      await apiClient.post('/access-control/unlock');
      toast({
        title: 'HỆ THỐNG MỞ KHÓA',
        message: 'Trạng thái phong tỏa đã được gỡ bỏ.',
        variant: 'success',
      });
    } catch (e: any) {
      toast({
        title: 'Lỗi',
        message: e?.response?.data?.message || 'Không thể thực thi lệnh.',
        variant: 'error',
      });
    } finally {
      setIsEmergencyLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title={t('iot_monitoring_title' as any) || "Trung tâm Giám sát IoT"}
        description="Theo dõi lưu lượng mạng thực tế và điều khiển hạ tầng tập trung."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 auto-rows-fr">
        {/* Column 1: Infrastructure Overview */}
        <div className="space-y-6">
           {/* Connectivity Summary */}
           <div className="bg-white border border-[#F0F0F0] p-6 shadow-sm flex flex-col justify-between h-[340px]">
              <div>
                 <div className="flex items-center space-x-2 mb-6">
                    <Wifi size={14} className="text-[#4680FF]" />
                    <h3 className="text-[10px] font-black text-[#262626] uppercase tracking-[0.2em]">Trạng thái Kết nối</h3>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="space-y-1">
                       <span className="text-[24px] font-black text-[#262626]">{devices.filter(d => d.status === 'ONLINE').length}</span>
                       <span className="block text-[8px] font-bold text-emerald-500 uppercase tracking-widest">Trực tuyến</span>
                    </div>
                    <div className="space-y-1">
                       <span className="text-[24px] font-black text-[#262626]">{devices.filter(d => d.status === 'OFFLINE').length}</span>
                       <span className="block text-[8px] font-bold text-red-500 uppercase tracking-widest">Ngoại tuyến</span>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="space-y-2">
                       <div className="flex justify-between text-[9px] font-bold uppercase text-[#8C8C8C]">
                          <span>Hiệu suất Mạng</span>
                          <span className="text-[#262626]">{Math.round((devices.filter(d => d.status === 'ONLINE').length / (devices.length || 1)) * 100)}%</span>
                       </div>
                       <div className="w-full h-1.5 bg-[#F5F5F5] overflow-hidden">
                          <div 
                             className="h-full bg-[#4680FF] transition-all duration-1000" 
                             style={{ width: `${(devices.filter(d => d.status === 'ONLINE').length / (devices.length || 1)) * 100}%` }} 
                          />
                       </div>
                    </div>
                 </div>
              </div>

              <div className="pt-6 border-t border-[#F0F0F0] flex items-center justify-between">
                 <span className="text-[8px] font-bold text-[#8C8C8C] uppercase tracking-widest">Tổng thiết bị: {devices.length}</span>
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
           </div>

           {/* Performance KPIs */}
           <div className="bg-[#262626] p-6 text-white h-[334px] flex flex-col justify-between">
              <div className="space-y-6">
                 <div className="flex items-center space-x-2">
                    <Cpu size={14} className="text-[#4680FF]" />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Chỉ số Hệ thống</h3>
                 </div>
                 
                 <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                       <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest">Uptime</span>
                       <span className="text-[12px] font-black">99.98%</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                       <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest">MTBF</span>
                       <span className="text-[12px] font-black text-blue-400">NOMINAL</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                       <span className="text-[8px] font-bold opacity-40 uppercase tracking-widest">Protocol</span>
                       <span className="text-[12px] font-black">v2.4-STABLE</span>
                    </div>
                 </div>
              </div>

              <div className="bg-white/5 p-4 flex items-center space-x-3 mt-4">
                 <Activity size={20} className="text-blue-500 animate-pulse" />
                 <span className="text-[8px] font-bold uppercase tracking-widest opacity-60">Edge Computing Node: Active</span>
              </div>
           </div>
        </div>

        {/* Column 2: Live Event Stream */}
        <div className="lg:col-span-1">
           <div className="bg-[#1A1C1E] border border-[#262626] h-[700px] flex flex-col">
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#1f2123]">
                 <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                    <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Dòng Sự kiện Thực tế</h3>
                 </div>
                 <RefreshCw size={14} className="text-white/20 animate-spin-slow cursor-pointer hover:text-white/50 transition-colors" />
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {liveEvents.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-10">
                    <Activity size={48} className="mb-4 text-white" />
                    <p className="text-[8px] font-black uppercase tracking-widest text-white/40">Đang quét tín hiệu mặng lưới...</p>
                  </div>
                ) : (
                  liveEvents.map((ev, i) => (
                    <div key={i} className="bg-white/[0.03] border border-white/5 p-4 hover:bg-white/[0.06] transition-all group">
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-[9px] font-medium text-blue-500/80 font-mono italic">{ev.timestamp}</span>
                          {!ev.isRegistered ? (
                             <div className="flex items-center space-x-1 px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-500">
                                <AlertTriangle size={8} />
                                <span className="text-[7px] font-black uppercase tracking-widest">Unknown</span>
                             </div>
                          ) : (
                             <div className="flex items-center space-x-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-200/20 text-emerald-500">
                                <BadgeCheck size={8} />
                                <span className="text-[7px] font-black uppercase tracking-widest">Verified</span>
                             </div>
                          )}
                        </div>
                        <div className="space-y-3">
                           <div className="flex flex-col">
                              <span className="text-[7px] font-black text-white/20 uppercase tracking-widest mb-1">Identity Node</span>
                              <div className="text-[11px] font-bold text-white group-hover:text-blue-400 transition-colors">
                                {ev.deviceName || formatMac(ev.mac)}
                              </div>
                           </div>
                           <div className="flex items-center justify-between p-2 bg-black/20 text-[8px] font-mono">
                              <span className="text-white/30 uppercase">Token UID</span>
                              <span className="text-emerald-400 font-bold tracking-widest">{ev.uid}</span>
                           </div>
                        </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="p-4 bg-black/40 border-t border-white/5">
                 <div className="flex items-center justify-between text-[7px] font-black text-white/20 uppercase tracking-widest">
                    <span>Live Stream Active</span>
                    <span>Buffer: 6/6 Events</span>
                 </div>
              </div>
           </div>
        </div>

        {/* Column 3: Control & Command Center */}
        <div className="space-y-6">
           <div className="bg-white border border-[#F0F0F0] p-6 shadow-sm flex flex-col h-[700px]">
              <div className="flex items-center space-x-2 mb-8">
                 <Zap size={14} className="text-red-600" />
                 <h3 className="text-[10px] font-black text-[#262626] uppercase tracking-[0.2em]">Trung tâm Điều hành</h3>
              </div>

              <div className="space-y-6 flex-1">
                 {/* Operational Actions */}
                 <div className="space-y-3">
                    <p className="text-[8px] font-black text-[#8C8C8C] uppercase tracking-widest mb-2">Vận hành Hệ thống</p>
                    <button 
                       onClick={handleRebootCluster}
                       className="w-full group flex items-center justify-between p-4 bg-[#F8F9FA] border border-[#EEEEEE] hover:border-[#4680FF] hover:bg-blue-50 transition-all"
                    >
                       <div className="flex items-center space-x-3">
                          <RotateCcw size={18} className="text-[#262626] group-hover:text-[#4680FF] transition-colors" />
                          <div className="text-left">
                             <span className="block text-[10px] font-black text-[#262626] uppercase">Khởi động lại Cluster</span>
                             <span className="block text-[7px] font-bold text-[#8C8C8C] uppercase tracking-wider">Restart all MQTT Nodes</span>
                          </div>
                       </div>
                       <div className="w-5 h-5 flex items-center justify-center bg-white border border-[#DDD] group-hover:border-[#4680FF] transition-all">
                          <span className="text-[8px] text-[#262626]">R</span>
                       </div>
                    </button>

                    <button 
                       onClick={() => setIsNotificationModalOpen(true)}
                       className="w-full group flex items-center justify-between p-4 bg-[#F8F9FA] border border-[#EEEEEE] hover:border-[#4680FF] hover:bg-blue-50 transition-all"
                    >
                       <div className="flex items-center space-x-3">
                          <Send size={18} className="text-[#262626] group-hover:text-[#4680FF] transition-colors" />
                          <div className="text-left">
                             <span className="block text-[10px] font-black text-[#262626] uppercase">Phát sóng Thông báo</span>
                             <span className="block text-[7px] font-bold text-[#8C8C8C] uppercase tracking-wider">Notify all authenticated users</span>
                          </div>
                       </div>
                    </button>
                 </div>

                 {/* Emergency Protocols */}
                 <div className="pt-8 mt-4 border-t border-[#F0F0F0] space-y-4">
                    <div className="flex items-center space-x-2 mb-4">
                       <AlertTriangle size={14} className="text-red-500" />
                       <span className="text-[9px] font-black text-red-600 uppercase tracking-widest">Giao thức Khẩn cấp</span>
                    </div>

                    <button
                       onClick={handleEmergencyStop}
                       disabled={isEmergencyLoading}
                       className="w-full h-24 bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center space-y-2 transition-all p-4 active:scale-95 disabled:opacity-50"
                    >
                       {isEmergencyLoading ? <Loader2 className="animate-spin" /> : <Zap size={24} fill="white" />}
                       <span className="text-[11px] font-black uppercase tracking-[0.2em]">Kích hoạt Phong tỏa</span>
                       <span className="text-[7px] font-bold uppercase opacity-60 tracking-widest">Lock all doors across zones</span>
                    </button>

                    <button
                       onClick={handleLiftLockdown}
                       disabled={isEmergencyLoading}
                       className="w-full h-14 border-2 border-emerald-500 text-emerald-600 hover:bg-emerald-50 flex items-center justify-center space-x-2 transition-all active:scale-95 disabled:opacity-50 font-black uppercase text-[10px] tracking-widest"
                    >
                       <BadgeCheck size={18} />
                       <span>Gỡ bỏ phong tỏa</span>
                    </button>
                 </div>
              </div>

              <div className="mt-6 pt-6 border-t border-[#F0F0F0] bg-[#F9F9F9] -mx-6 -mb-6 p-6">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                       <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                       <span className="text-[8px] font-black text-[#262626] uppercase tracking-widest">System Ready</span>
                    </div>
                    <span className="text-[8px] font-black text-[#BFBFBF] tracking-tighter">EN-VN SEC v2.4</span>
                 </div>
              </div>
           </div>
        </div>
      </div>

      <SendNotificationModal 
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
      />
    </div>
  );
}
