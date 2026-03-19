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

  const fetchData = async () => {
    try {
      const [devRes, zoneRes] = await Promise.all([
        apiClient.get('/devices'),
        apiClient.get('/zones'),
      ]);
      setDevices(devRes.data);
      setZones(zoneRes.data);
    } catch (error) {
      console.error('Failed to fetch inventory', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredDevices = devices.filter(device => {
    const matchesSearch = 
      device.device_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      device.mac_address.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || device.status === statusFilter;
    const matchesZone = zoneFilter === 'ALL' || device.zone?.id === zoneFilter;

    return matchesSearch && matchesStatus && matchesZone;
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
    try {
      if (editingDevice) {
        await apiClient.patch(`/devices/${editingDevice.id}`, formData);
        toast({
          title: 'Infrastructure Synced',
          message: `Node "${formData.device_name}" updated in the network registry.`,
          variant: 'success'
        });
      } else {
        await apiClient.post('/devices', formData);
        toast({
          title: 'Node Provisioned',
          message: `New hardware node "${formData.device_name}" added to the surveillance grid.`,
          variant: 'success'
        });
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: 'Registry Error',
        message: 'Problem syncing changes with infrastructure. Please check sensor parameters.',
        variant: 'error'
      });
    }
  };

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: 'Decommission Node',
      message: 'Are you sure you want to decommission this hardware node? This will terminate all active connections.',
      type: 'danger',
      confirmText: 'Execute Decommission'
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/devices/${id}`);
        toast({
          title: 'Node Decommissioned',
          message: 'Hardware node removed from active service.',
          variant: 'success'
        });
        fetchData();
      } catch (error) {
        toast({
          title: 'Decommission Failure',
          message: 'Failed to off-board node. Critical link active.',
          variant: 'error'
        });
      }
    }
  };

  const handleReboot = async (id: string, name: string) => {
    const isConfirmed = await confirm({
      title: 'Emergency Reboot',
      message: `INITIATE EMERGENCY REBOOT: Are you sure you want to reboot the node "${name}"? This will cause a temporary service disruption and log current state to audit.`,
      type: 'danger',
      confirmText: 'Initiate Reboot'
    });

    if (isConfirmed) {
      try {
        await apiClient.post(`/devices/${id}/reboot`);
        toast({
          title: 'Command Dispatched',
          message: `Emergency reboot command successfully sent to ${name}. Deployment pending update.`,
          variant: 'success'
        });
      } catch (error) {
        toast({
          title: 'Communication Failure',
          message: 'Failed to send reboot command. Check network stability.',
          variant: 'error'
        });
      }
    }
  };

  const getStatusColor = (status: string, lastHeartbeat?: string) => {
    if (!lastHeartbeat) return 'bg-gray-300';
    const last = new Date(lastHeartbeat).getTime();
    const now = new Date().getTime();
    const diff = (now - last) / 1000;
    
    // If heartbeat older than 90s, mark as offline
    if (diff > 90) return 'bg-red-500';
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
        title={t('smart_devices' as any) || "Smart Devices"}
        description="Manage hardware nodes, RFID readers, and zone deployment."
      >
        <button 
          onClick={() => handleOpenModal()} 
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>Provision Node</span>
        </button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-none border border-[#F0F0F0] flex flex-col lg:flex-row lg:items-center gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
          <input 
            type="text" 
            placeholder="Search by node name or MAC..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F8F9FA] border-none rounded-none pl-12 pr-6 py-3 text-[11px] font-bold tracking-widest uppercase outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]" 
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-none border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Status:</span>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">ALL STATUS</option>
              <option value="ONLINE">ONLINE</option>
              <option value="OFFLINE">OFFLINE</option>
            </select>
          </div>
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-none border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Zone:</span>
            <select 
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">ALL ZONES</option>
              {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
            </select>
          </div>
          <button 
            onClick={() => {setSearchQuery(''); setStatusFilter('ALL'); setZoneFilter('ALL');}}
            className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-none flex items-center space-x-1"
          >
            <X size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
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
             <p className="text-sm font-bold text-[#8C8C8C]">No nodes match your search criteria.</p>
          </div>
        ) : (
          filteredDevices.map((device) => (
            <Card key={device.id} className="group hover:border-[#4680FF]/30 transition-all border-[#F0F0F0]">
               <div className="space-y-6">
                  <div className="flex justify-between items-start">
                     <div className={`w-12 h-12 rounded-none flex items-center justify-center transition-colors ${device.status === 'ONLINE' ? 'bg-[#F0F4FF] text-[#4680FF]' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                        <Cpu size={24} />
                     </div>
                     <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status, device.last_heartbeat)}`} />
                        <span className={`px-2 py-1 rounded-none text-[8px] font-bold font-sans uppercase tracking-widest ${device.status === 'ONLINE' ? 'bg-green-50 text-green-500' : 'bg-red-50 text-red-500'}`}>
                           {device.status}
                        </span>
                     </div>
                  </div>

                  <div className="space-y-4">
                     <div>
                        <h3 className="text-sm font-bold font-sans text-[#262626] tracking-tight">{device.device_name}</h3>
                        <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest mt-0.5">{device.mac_address}</p>
                     </div>

                     <div className="p-3 bg-[#F8F9FA] rounded-none space-y-2 border border-[#F0F0F0]">
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight">Uptime</span>
                           <span className="text-[10px] font-bold font-sans text-[#262626]">{formatUptime(device.uptime)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                           <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight">Memory</span>
                           <span className="text-[10px] font-bold font-sans text-[#262626]">{device.memory_usage || 0} KB</span>
                        </div>
                     </div>

                     <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                           <MapPin size={12} className="text-[#4680FF]" />
                           <span className="text-[10px] font-extrabold text-[#8C8C8C] uppercase tracking-tight">{device.zone?.zone_name || 'UNASSIGNED'}</span>
                        </div>
                     </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[#F8F9FA]">
                     <div className="flex items-center space-x-1">
                        <button 
                          onClick={() => handleReboot(device.id, device.device_name)}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-500 text-amber-500 hover:text-white rounded-none transition-all text-[8px] font-bold font-sans uppercase tracking-widest flex items-center space-x-1"
                        >
                           <RotateCcw size={10} />
                           <span>Reboot</span>
                        </button>
                     </div>
                     <div className="flex items-center space-x-2">
                        <button onClick={() => handleOpenModal(device)} className="p-2 text-[#BFBFBF] hover:text-[#4680FF] transition-colors"><Edit2 size={16} /></button>
                        <button onClick={() => handleDelete(device.id)} className="p-2 text-[#BFBFBF] hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                     </div>
                  </div>
               </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDevice ? 'Node Configuration' : 'Node Provisioning'}
      >
        <form onSubmit={handleSubmit} className="space-y-6 p-4">
          <div className="space-y-4">
            <FormField label="Identifier Label">
              <Input 
                value={formData.device_name} 
                onChange={(e) => setFormData({...formData, device_name: e.target.value})}
                placeholder="e.g. Gateway Primary"
                required
                className="h-12 font-bold bg-[#F8F9FA] border-none rounded-none px-4"
              />
            </FormField>
            <FormField label="Hardware MAC Address">
              <Input 
                value={formData.mac_address} 
                onChange={(e) => setFormData({...formData, mac_address: e.target.value})}
                placeholder="00:00:00:00:00:00"
                required
                className="h-12 font-bold bg-[#F8F9FA] border-none rounded-none px-4 font-mono"
              />
            </FormField>
            <FormField label="Deployment Zone">
              <Select 
                value={formData.zoneId}
                onChange={(e) => setFormData({...formData, zoneId: e.target.value})}
                required
                className="h-12 font-bold font-sans uppercase text-[10px] tracking-widest bg-[#F8F9FA] border-none rounded-none px-4"
              >
                <option value="">Select Zone</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>
          
          <button type="submit" className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-none shadow-lg shadow-[#4680FF]/10 transition-all">
            {editingDevice ? 'Finalize Changes' : 'Execute Deployment'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
