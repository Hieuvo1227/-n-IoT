'use client';
// force-recompile: 2026-03-27 16:00
// force-recompile: 2026-03-27 16:00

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
  AlertTriangle,
  Ghost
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
import { useDebounce } from '@/hooks';
import { Pagination } from '@/components/shared/Pagination';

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

const formatMac = (mac: string) => {
  const clean = mac.replace(/:/g, '').toUpperCase();
  return clean.match(/.{1,2}/g)?.join(':') || clean;
};

const DeviceCard = ({ device, serverTime, handleReboot, handleOpenModal, handleDelete }: { 
  device: Device; 
  serverTime: string | null;
  handleReboot: (id: string, name: string) => void;
  handleOpenModal: (device: Device) => void;
  handleDelete: (id: string) => void;
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusColor = (status: string, lastHeartbeat?: string) => {
    if (!lastHeartbeat) return 'bg-gray-300';
    const last = new Date(lastHeartbeat).getTime();
    const now = serverTime ? new Date(serverTime).getTime() : new Date().getTime();
    const diff = (now - last) / 1000;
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
    <Card 
      key={device.id} 
      className={`group hover:border-[#4680FF]/30 transition-all border border-[#E8E8E8] bg-transparent rounded-xl overflow-hidden relative p-4 flex flex-col justify-between min-h-[160px] ${isExpanded ? 'col-span-1 sm:col-span-2 lg:col-span-2 p-8' : ''}`}
    >
        <div className="space-y-4">
          <div className="flex justify-between items-start">
              <div className={`${isExpanded ? 'w-16 h-16' : 'w-10 h-10'} rounded-xl flex items-center justify-center transition-all shadow-sm ${device.status === 'ONLINE' ? 'bg-[#F0F4FF] text-[#4680FF]' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                <Cpu size={isExpanded ? 32 : 20} />
              </div>
              <div className="flex flex-col items-end space-y-1">
                <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status, device.last_heartbeat)}`} />
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-black font-sans uppercase tracking-widest ${device.status === 'ONLINE' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {device.status === 'ONLINE' ? 'ONLINE' : 'OFFLINE'}
                    </span>
                </div>
                {isExpanded && <span className="text-[8px] font-bold text-[#BFBFBF] uppercase tracking-tighter italic">ID: {device.id}</span>}
              </div>
          </div>

          <div>
              <h3 className={`${isExpanded ? 'text-xl' : 'text-sm'} font-black font-sans text-[#262626] tracking-tight group-hover:text-[#4680FF] transition-colors truncate`}>{device.device_name}</h3>
              <button 
                onClick={() => {navigator.clipboard.writeText(device.mac_address); toast({title: 'Đã sao chép MAC', message: device.mac_address, variant: 'success'})}}
                className="text-[9px] font-bold text-[#8C8C8C] hover:text-[#4680FF] font-mono uppercase tracking-widest mt-0.5 flex items-center space-x-1 transition-colors"
              >
                <span>{formatMac(device.mac_address)}</span>
              </button>
          </div>

          {isExpanded && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="p-4 bg-[#F8F9FA] rounded-xl border border-[#F0F0F0]">
                <div className="flex items-center space-x-1.5 mb-1 text-[#8C8C8C]">
                  <Activity size={12} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Uptime</span>
                </div>
                <span className="text-[10px] font-bold font-mono text-[#262626]">{formatUptime(device.uptime)}</span>
              </div>
              <div className="p-4 bg-[#F8F9FA] rounded-xl border border-[#F0F0F0]">
                <div className="flex items-center space-x-1.5 mb-1 text-[#8C8C8C]">
                  <Server size={12} />
                  <span className="text-[9px] font-black uppercase tracking-widest">Memory</span>
                </div>
                <span className="text-[10px] font-bold font-mono text-[#262626]">{device.memory_usage || 0} KB</span>
              </div>
              <div className="col-span-2 p-4 bg-[#F8F9FA] rounded-xl border border-[#F0F0F0] flex items-center justify-between">
                 <div className="flex items-center space-x-2">
                    <MapPin size={12} className="text-[#4680FF]" />
                    <span className="text-[9px] font-black text-[#8C8C8C] uppercase tracking-widest">Khu vực</span>
                 </div>
                 <span className="text-[10px] font-black text-[#262626] uppercase">{device.zone?.zone_name || 'CHƯA PHÂN VÙNG'}</span>
              </div>
              <div className="col-span-2 flex space-x-2">
                 <button 
                   onClick={() => handleReboot(device.id, device.device_name)}
                   className="flex-1 px-4 py-3 bg-[#262626] hover:bg-black text-white text-[9px] font-black uppercase tracking-widest transition-all flex items-center justify-center space-x-2"
                 >
                    <RotateCcw size={14} />
                    <span>Khởi động lại</span>
                 </button>
                 <button onClick={() => handleOpenModal(device)} className="p-3 text-[#BFBFBF] hover:text-[#4680FF] hover:bg-blue-50 rounded-xl transition-all border border-[#F0F0F0]"><Edit2 size={18} /></button>
                 <button onClick={() => handleDelete(device.id)} className="p-3 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-xl transition-all border border-[#F0F0F0]"><Trash2 size={18} /></button>
              </div>
            </div>
          )}
        </div>

        <div className={`mt-auto pt-3 border-t border-[#F8F9FA] flex items-center justify-between ${isExpanded ? 'mt-8' : ''}`}>
           <div className="flex items-center text-[8px] font-black text-[#BFBFBF] uppercase tracking-widest">
              <Wifi size={10} className="mr-1 text-[#4680FF]" />
              Sync Active
           </div>
           <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[8px] font-black text-[#4680FF] uppercase tracking-widest hover:underline"
           >
              {isExpanded ? 'Thu gọn' : 'Chi tiết'}
           </button>
        </div>
    </Card>
  );
};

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
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const debouncedSearch = useDebounce(searchQuery, 500);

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
      params.append('limit', '5');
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

      <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? (
          Array(5).fill(0).map((_, i) => (
            <Card key={i} className="h-40 border-[#F0F0F0] p-4 space-y-4">
               <div className="flex justify-between items-start">
                  <Skeleton className="w-10 h-10 rounded-none" />
                  <Skeleton className="h-4 w-12" />
               </div>
               <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
               </div>
            </Card>
          ))
        ) : filteredDevices.length === 0 ? (
          <div className="col-span-full py-24 bg-transparent border border-[#E8E8E8] rounded-xl flex flex-col items-center justify-center space-y-6 shadow-sm">
             <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                <Ghost size={40} strokeWidth={1.5} />
             </div>
             <div className="text-center space-y-2">
                <p className="text-sm font-black text-[#262626] uppercase tracking-widest">Không có Dữ liệu</p>
                <p className="text-[11px] font-bold text-[#8C8C8C] max-w-sm mx-auto uppercase tracking-wider leading-relaxed">Không có nút thiết bị cục bộ nào khớp với tiêu chí tìm kiếm của bạn.</p>
             </div>
          </div>
        ) : (
          filteredDevices.map((device) => (
            <DeviceCard 
              key={device.id}
              device={device}
              serverTime={serverTime}
              handleReboot={handleReboot}
              handleOpenModal={handleOpenModal}
              handleDelete={handleDelete}
            />
          ))
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-8 bg-white p-6 border border-[#F0F0F0]">
          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalItems}
            itemsPerPage={5}
          />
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
