'use client';

import React, { useEffect, useState } from 'react';
import { 
  Cpu, 
  Plus, 
  Edit2, 
  Trash2, 
  Wifi, 
  WifiOff, 
  MapPin, 
  Tag, 
  Server, 
  Activity, 
  BadgeCheck, 
  RotateCcw,
  Search,
  X,
  AlertTriangle
} from 'lucide-react';
import apiClient from '@/lib/api-client';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks/useDebounce';
import { io, Socket } from 'socket.io-client';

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

interface Zone {
  id: string;
  zone_name: string;
}

export default function DeviceManagementPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [devices, setDevices] = useState<Device[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [formData, setFormData] = useState({
    device_name: '',
    mac_address: '',
    zoneId: '',
  });

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const [serverTime, setServerTime] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchQuery, 500);

  // MAC Formatter
  const formatMac = (mac: string) => {
    const clean = mac.replace(/:/g, '').toUpperCase();
    return clean.match(/.{1,2}/g)?.join(':') || clean;
  };

  const fetchStaticData = async () => {
    try {
      const zoneRes = await apiClient.get('/zones');
      setZones(zoneRes.data.data || zoneRes.data); // Handle both old and new formats for zones
    } catch (error) {
      console.error('Failed to fetch zones', error);
    }
  };

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '10');
      if (debouncedSearch) params.append('search', debouncedSearch);
      
      const res = await apiClient.get(`/devices?${params.toString()}`);
      setDevices(res.data.data);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.total);
      if (res.data.serverTime) setServerTime(res.data.serverTime);
    } catch (error) {
      console.error('Failed to fetch inventory', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaticData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    fetchDevices();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, currentPage]);

  useEffect(() => {
    const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      withCredentials: true,
      transports: ['polling', 'websocket']
    });

    socket.on('connect', () => {
      console.log('Live Monitor Connected successfully');
      toast({ title: 'Live Monitor', message: 'Hệ thống giám sát đã kết nối', variant: 'success' });
    });

    socket.on('connect_error', (error) => {
      console.error('Socket Connection Error:', error);
      toast({ title: 'Lỗi kết nối', message: 'Không thể kết nối tới máy chủ giám sát', variant: 'error' });
    });
    
    socket.on('live-device-request', (data) => {
      console.log('Received live-device-request:', data);
      setLiveEvents(prev => [{
        mac: data.mac,
        uid: data.uid,
        timestamp: data.timestamp,
        isRegistered: data.isRegistered,
        deviceName: data.deviceName
      }, ...prev].slice(0, 5));
      
      // If the device just came online, we might want to refresh the list 
      // but only if it's currently registered to show the green ONLINE status
      if (data.isRegistered) {
        fetchDevices();
      }
    });

    return () => { socket.disconnect(); };
  }, []); // Run once on mount

  const filteredDevices = devices.filter(device => {
    const matchesStatus = statusFilter === 'ALL' || device.status === statusFilter;
    const matchesZone = zoneFilter === 'ALL' || device.zone?.id === zoneFilter;

    return matchesStatus && matchesZone;
  });

  const handleOpenModal = (device?: Device) => {
    if (device) {
      setEditingDevice(device);
      setFormData({
        device_name: device.device_name,
        mac_address: device.mac_address,
        zoneId: device.zone?.id || '',
      });
    } else {
      setEditingDevice(null);
      setFormData({ device_name: '', mac_address: '', zoneId: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...formData,
      zoneId: formData.zoneId === '' ? undefined : formData.zoneId
    };

    try {
      if (editingDevice) {
        await apiClient.patch(`/devices/${editingDevice.id}`, payload);
        toast({
          title: 'Cơ sở hạ tầng đã đồng bộ',
          message: `Nút "${formData.device_name}" đã được cập nhật trong sổ đăng ký mạng.`,
          variant: 'success'
        });
      } else {
        await apiClient.post('/devices', payload);
        toast({
          title: 'Đã cấp phát Nút',
          message: `Nút phần cứng mới "${formData.device_name}" đã được thêm vào lưới giám sát.`,
          variant: 'success'
        });
      }
      setIsModalOpen(false);
      fetchDevices();
    } catch (error: any) {
       toast({
        title: 'Lỗi đăng ký',
        message: error.response?.data?.message || 'Có vấn đề khi đồng bộ hóa thay đổi với cơ sở hạ tầng. Vui lòng kiểm tra mã MAC hoặc kết nối mạng.',
        variant: 'error'
      });
    }
  };

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: 'Hủy bỏ Nút',
      message: 'Bạn có chắc chắn muốn hủy bỏ nút phần cứng này không? Điều này sẽ chấm dứt tất cả các kết nối đang hoạt động.',
      type: 'danger',
      confirmText: 'Thực hiện hủy bỏ'
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/devices/${id}`);
         toast({
          title: 'Nút đã được hủy bỏ',
          message: 'Nút phần cứng đã được gỡ bỏ khỏi dịch vụ hoạt động.',
          variant: 'success'
        });
        fetchDevices();
      } catch (error) {
         toast({
          title: 'Hủy bỏ thất bại',
          message: 'Không thể gỡ bỏ nút. Liên kết quan trọng đang hoạt động.',
          variant: 'error'
        });
      }
    }
  };

  const handleReboot = async (id: string, name: string) => {
    const isConfirmed = await confirm({
      title: 'Khởi động lại khẩn cấp',
      message: `BẮT ĐẦU KHỞI ĐỘNG LẠI KHẨN CẤP: Bạn có chắc chắn muốn khởi động lại nút "${name}" không? Điều này sẽ gây ra gián đoạn dịch vụ tạm thời và ghi lại trạng thái hiện tại vào nhật ký kiểm tra.`,
      type: 'danger',
      confirmText: 'Bắt đầu khởi động lại'
    });

    if (isConfirmed) {
      try {
        await apiClient.post(`/devices/${id}/reboot`);
         toast({
          title: 'Lệnh đã được gửi',
          message: `Lệnh khởi động lại khẩn cấp đã được gửi thành công đến ${name}. Đang chờ cập nhật triển khai.`,
          variant: 'success'
        });
      } catch (error) {
         toast({
          title: 'Lỗi giao tiếp',
          message: 'Không thể gửi lệnh khởi động lại. Kiểm tra độ ổn định của mạng.',
          variant: 'error'
        });
      }
    }
  };

  const getStatusColor = (status: string, lastHeartbeat?: string) => {
    if (!lastHeartbeat) return 'bg-gray-300';
    const last = new Date(lastHeartbeat).getTime();
    const now = serverTime ? new Date(serverTime).getTime() : new Date().getTime();
    const diff = (now - last) / 1000;
    
    // If heartbeat older than 120s (be more lenient), mark as offline
    if (diff > 120) return 'bg-red-500';
    return 'bg-green-500 animate-pulse';
  };

  const formatUptime = (seconds?: number) => {
    if (!seconds) return '0s';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('smart_devices' as any) || "Thiết bị Thông minh"}
        description="Quản lý các nút phần cứng, đầu đọc RFID và triển khai khu vực."
      >
        <button 
          onClick={() => handleOpenModal()} 
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Cấp phát Nút</span>
        </button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-none border border-[#F0F0F0] flex flex-col lg:flex-row lg:items-center gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
          <input 
            type="text" 
            placeholder="Tìm kiếm theo tên nút hoặc MAC..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F8F9FA] border-none rounded-none pl-12 pr-6 py-3 text-[11px] font-bold tracking-widest uppercase outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]" 
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-none border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Trạng thái:</span>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">TẤT CẢ TRẠNG THÁI</option>
              <option value="ONLINE">TRỰC TUYẾN</option>
              <option value="OFFLINE">NGOẠI TUYẾN</option>
            </select>
          </div>
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-none border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Khu vực:</span>
            <select 
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">TẤT CẢ KHU VỰC</option>
              {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
            </select>
          </div>
          <button 
            onClick={() => {setSearchQuery(''); setStatusFilter('ALL'); setZoneFilter('ALL');}}
            className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-none flex items-center space-x-1"
          >
            <X size={12} />
            <span>Đặt lại</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Devices Grid */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <Card key={i} className="h-64 border-[#F0F0F0] p-6 space-y-6">
                   <div className="flex justify-between items-start">
                      <Skeleton className="w-12 h-12 rounded-none" />
                      <Skeleton className="h-4 w-16" />
                   </div>
                   <div className="space-y-4">
                      <Skeleton className="h-6 w-32" />
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-12 w-full mt-2" />
                   </div>
                </Card>
              ))
            ) : filteredDevices.length === 0 ? (
              <div className="col-span-full py-20 bg-white border border-[#F0F0F0] rounded-none flex flex-col items-center justify-center space-y-4">
                 <div className="w-16 h-16 bg-[#F8F9FA] rounded-none flex items-center justify-center text-[#BFBFBF]">
                    <Cpu size={32} />
                 </div>
                 <p className="text-sm font-bold text-[#8C8C8C]">Không có nút nào khớp với tiêu chí tìm kiếm của bạn.</p>
              </div>
            ) : (
              filteredDevices.map((device) => (
                <Card key={device.id} className="group hover:border-[#4680FF]/30 transition-all border-[#F0F0F0] overflow-hidden relative">
                   <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                      <Server size={80} />
                   </div>
                   
                   <div className="space-y-6 relative z-10">
                      <div className="flex justify-between items-start">
                         <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all shadow-sm ${device.status === 'ONLINE' ? 'bg-[#F0F4FF] text-[#4680FF] ring-4 ring-blue-50' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                            <Cpu size={28} />
                         </div>
                         <div className="flex flex-col items-end space-y-1">
                            <div className="flex items-center space-x-2">
                               <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status, device.last_heartbeat)}`} />
                               <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold font-sans uppercase tracking-widest ${device.status === 'ONLINE' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                  {device.status === 'ONLINE' ? 'ONLINE' : 'OFFLINE'}
                               </span>
                            </div>
                            <span className="text-[8px] font-bold text-[#BFBFBF] uppercase tracking-tighter italic">ID: {device.id.slice(0,8)}</span>
                         </div>
                      </div>

                      <div className="space-y-5">
                         <div>
                            <h3 className="text-base font-bold font-sans text-[#262626] tracking-tight group-hover:text-[#4680FF] transition-colors">{device.device_name}</h3>
                            <button 
                              onClick={() => {navigator.clipboard.writeText(device.mac_address); toast({title: 'Đã sao chép MAC', message: device.mac_address, variant: 'success'})}}
                              className="text-[10px] font-bold text-[#8C8C8C] hover:text-[#4680FF] font-mono uppercase tracking-widest mt-0.5 flex items-center space-x-1 transition-colors"
                            >
                              <span>{formatMac(device.mac_address)}</span>
                            </button>
                         </div>

                         <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#F0F0F0] group-hover:bg-white transition-colors">
                               <div className="flex items-center space-x-1.5 mb-1">
                                  <Activity size={12} className="text-[#4680FF]" />
                                  <span className="text-[9px] font-extrabold text-[#8C8C8C] uppercase tracking-widest">Uptime</span>
                               </div>
                               <span className="text-[10px] font-bold font-mono text-[#262626]">{formatUptime(device.uptime)}</span>
                            </div>
                            <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#F0F0F0] group-hover:bg-white transition-colors">
                               <div className="flex items-center space-x-1.5 mb-1">
                                  <Server size={12} className="text-[#4680FF]" />
                                  <span className="text-[9px] font-extrabold text-[#8C8C8C] uppercase tracking-widest">RAM</span>
                               </div>
                               <div className="space-y-1">
                                  <span className="text-[10px] font-bold font-mono text-[#262626]">{device.memory_usage || 0} KB</span>
                                  <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-400" style={{ width: `${Math.min((device.memory_usage || 0) / 5.2, 100)}%` }} />
                                  </div>
                               </div>
                            </div>
                         </div>

                         <div className="flex items-center space-x-2 bg-gray-50/50 p-2 rounded-lg">
                            <MapPin size={12} className="text-[#BFBFBF]" />
                            <span className="text-[10px] font-extrabold text-[#8C8C8C] uppercase tracking-widest">{device.zone?.zone_name || 'CHƯA PHÂN VÙNG'}</span>
                         </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-[#F8F9FA]">
                         <button 
                           onClick={() => handleReboot(device.id, device.device_name)}
                           className="px-4 py-2 bg-[#F8F9FA] hover:bg-amber-50 text-[#8C8C8C] hover:text-amber-600 rounded-xl transition-all text-[9px] font-bold font-sans uppercase tracking-widest flex items-center space-x-2"
                         >
                            <RotateCcw size={12} />
                            <span>Khởi động lại</span>
                         </button>
                         <div className="flex items-center space-x-1">
                            <button onClick={() => handleOpenModal(device)} className="p-2.5 text-[#BFBFBF] hover:text-[#4680FF] hover:bg-blue-50 rounded-lg transition-all"><Edit2 size={18} /></button>
                            <button onClick={() => handleDelete(device.id)} className="p-2.5 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Trash2 size={18} /></button>
                         </div>
                      </div>
                   </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Live Activity Monitor */}
        <div className="lg:col-span-4 space-y-4 sticky top-6">
          <div className="bg-[#1A1C1E] rounded-2xl p-5 border border-white/5 shadow-2xl overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Activity className="text-blue-500 animate-pulse" size={40} />
            </div>
            
            <div className="flex items-center space-x-2 mb-6 border-b border-white/5 pb-4">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
              <h3 className="text-sm font-bold text-white uppercase tracking-widest font-sans">Giám sát sự kiện thực (Live)</h3>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10">
              {liveEvents.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center text-white/20">
                    <Wifi size={24} />
                  </div>
                  <p className="text-[11px] font-bold text-white/30 uppercase tracking-widest leading-relaxed px-10">
                    Đang chờ tín hiệu từ mạng lưới thiết bị...
                  </p>
                </div>
              ) : (
                liveEvents.map((ev, i) => (
                  <div key={i} className="bg-white/5 border border-white/5 p-4 rounded-xl hover:bg-white/10 transition-colors group">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold text-blue-400 font-mono tracking-wider">{ev.timestamp}</span>
                      {!ev.isRegistered && (
                        <div className="flex items-center space-x-1 animate-pulse">
                          <AlertTriangle size={10} className="text-amber-500" />
                          <span className="text-[9px] font-bold text-amber-500 uppercase tracking-tighter">Unknown Node</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                       <div className="flex justify-between items-center text-[11px]">
                          <span className="text-white/40 uppercase font-extrabold tracking-tighter">MAC</span>
                          <button 
                            onClick={() => {
                              if (ev.isRegistered) {
                                const existing = devices.find(d => d.mac_address.replace(/:/g, '').toUpperCase() === ev.mac.toUpperCase());
                                if (existing) handleOpenModal(existing);
                                toast({ title: 'Thiết bị đã đăng ký', message: `Đang mở cấu hình cho ${ev.deviceName}`, variant: 'info' });
                              } else {
                                setFormData({ ...formData, mac_address: ev.mac, device_name: '' });
                                setEditingDevice(null);
                                setIsModalOpen(true);
                                toast({ title: 'Đã nhập MAC', message: ev.mac, variant: 'success' });
                              }
                            }}
                            className="bg-white/10 hover:bg-white/20 text-white font-mono px-2 py-1 rounded transition-colors"
                          >
                             {formatMac(ev.mac)}
                          </button>
                       </div>
                       <div className="flex justify-between items-center text-[11px]">
                          <span className="text-white/40 uppercase font-extrabold tracking-tighter">UID</span>
                          <span className="text-green-400 font-bold tracking-widest font-mono">{ev.uid}</span>
                       </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-6 pt-4 border-t border-white/5 flex justify-center">
              <span className="text-[9px] font-bold text-white/20 uppercase tracking-[0.2em]">SAMS Network Monitoring</span>
            </div>
          </div>

          <Card className="bg-gradient-to-br from-[#4680FF] to-[#004AEB] border-none p-5 text-white overflow-hidden relative shadow-xl shadow-blue-500/20">
             <div className="absolute -bottom-6 -right-6 opacity-20 transform -rotate-12 translate-x-4 translate-y-4">
                <Cpu size={120} />
             </div>
             <div className="relative z-10 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-widest opacity-80">Trạng thái hạ tầng</h4>
                <div className="flex items-end justify-between">
                   <div className="text-3xl font-bold font-sans">{devices.filter(d => d.status === 'ONLINE').length} / {devices.length}</div>
                   <div className="text-[10px] font-bold uppercase tracking-widest bg-white/20 px-2 py-1 rounded-none">Active Nodes</div>
                </div>
                <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                   <div className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]" style={{ width: `${(devices.filter(d => d.status === 'ONLINE').length / (devices.length || 1)) * 100}%` }} />
                </div>
             </div>
          </Card>
        </div>
      </div>

      {/* Pagination Controls */}
      {!loading && totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between bg-white p-4 border border-[#F0F0F0]">
          <div className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">
            Hiển thị {devices.length} / {totalItems} thiết bị
          </div>
          <div className="flex items-center space-x-2">
            <Button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              variant="secondary"
              className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0] rounded-none"
            >
              Trước
            </Button>
            
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 text-[10px] font-bold transition-all ${
                    currentPage === p 
                      ? 'bg-[#4680FF] text-white shadow-md shadow-[#4680FF]/10' 
                      : 'text-[#8C8C8C] hover:bg-[#F8F9FA] hover:text-[#4680FF]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              variant="secondary"
              className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0] rounded-none"
            >
              Tiếp
            </Button>
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDevice ? 'Cấu hình Nút' : 'Cấp phát Nút'}
      >
        <form onSubmit={handleSubmit} className="space-y-6 p-4">
          <div className="space-y-4">
            <FormField label="Nhãn nhận dạng">
              <Input 
                value={formData.device_name} 
                onChange={(e) => setFormData({...formData, device_name: e.target.value})}
                placeholder="Vd: Cổng chính"
                required
                className="h-12 font-bold bg-[#F8F9FA] border-none rounded-none px-4"
              />
            </FormField>
            <FormField label="Địa chỉ MAC phần cứng">
              <Input 
                value={formData.mac_address} 
                onChange={(e) => setFormData({...formData, mac_address: e.target.value})}
                placeholder="00:00:00:00:00:00"
                required
                className="h-12 font-bold bg-[#F8F9FA] border-none rounded-none px-4 font-mono"
              />
            </FormField>
            <FormField label="Khu vực triển khai">
              <Select 
                value={formData.zoneId}
                onChange={(e) => setFormData({...formData, zoneId: e.target.value})}
                required
                className="h-12 font-bold font-sans uppercase text-[10px] tracking-widest bg-[#F8F9FA] border-none rounded-none px-4"
              >
                <option value="">Chọn khu vực</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>
          
          <button type="submit" className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-none shadow-lg shadow-[#4680FF]/10 transition-all">
            {editingDevice ? 'Hoàn tất thay đổi' : 'Thực hiện triển khai'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
