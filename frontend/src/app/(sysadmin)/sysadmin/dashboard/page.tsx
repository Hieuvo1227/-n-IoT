'use client';

import React from 'react';
import useSWR from 'swr';
import { 
  Users, 
  Cpu, 
  Activity, 
  ShieldAlert, 
  ArrowRight, 
  MapPin, 
  RefreshCw, 
  Layers, 
  Zap,
  Loader2
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function SysAdminDashboard() {
  const { t } = useTranslation();
  
  // SWR automatically handles caching, revalidation, and retry on error
  const { data, error, isLoading, mutate } = useSWR('/stats/overview', fetcher, {
    refreshInterval: 10000, // Revalidate every 10 seconds
  });

  if (error) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4 text-red-500">
        <ShieldAlert size={48} className="animate-pulse" />
        <p className="text-sm font-bold uppercase tracking-widest">Lỗi kết nối Backend Analytics</p>
        <button onClick={() => mutate()} className="text-[10px] text-[#4680FF] underline mt-2">Thử lại</button>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4 text-[#BFBFBF]">
        <Loader2 className="animate-spin h-8 w-8 text-[#4680FF]" />
        <p className="text-[10px] font-bold uppercase tracking-widest leading-none">Khởi tạo Neural Dashboard...</p>
      </div>
    );
  }

  const { totalUsers, totalDevices, totalZones, onlineDevices, pendingAlerts, todayEntries, trends, recentAlerts } = data;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <PageHeader 
        title={t('dashboard' as any) || "Trạm Điều Khiển Trung Tâm"} 
        description="Giám sát tổng quan hệ thống SAMS, trạng thái thiết bị IoT và phân tích an ninh theo thời gian thực."
        portalName="SYSADMIN"
      />

      {/* Global Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-blue-50 rounded-none text-[#4680FF]">
                 <Users size={20} />
              </div>
              <span className="text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-widest">Active</span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{totalUsers.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">Tổng sự quản lý</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-indigo-50 rounded-none text-indigo-500">
                 <Cpu size={20} />
              </div>
              <span className={`text-[10px] font-bold font-sans uppercase tracking-widest ${onlineDevices === totalDevices ? 'text-emerald-500' : 'text-amber-500'}`}>
                {onlineDevices} ONLINE
              </span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{totalDevices.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">Tổng Nodes IoT</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-emerald-50 rounded-none text-emerald-500">
                 <Activity size={20} />
              </div>
              <span className="text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-widest">Hôm nay</span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{todayEntries.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">Lượt vào hợp lệ</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-red-50 rounded-none text-red-500">
                 <ShieldAlert size={20} />
              </div>
              <span className={`text-[10px] font-bold font-sans uppercase tracking-widest ${pendingAlerts > 0 ? 'text-red-500 animate-pulse' : 'text-emerald-500'}`}>
                {pendingAlerts > 0 ? 'Cần xử lý' : 'An toàn'}
              </span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{pendingAlerts}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">Cảnh báo chưa xử lý</div>
           </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trend Chart (Recharts) */}
        <Card title="Traffic Analytics" description="Xu hướng lưu lượng truy cập 7 ngày qua" className="lg:col-span-2">
           <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4680FF" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#4680FF" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#8C8C8C', fontWeight: 'bold' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#8C8C8C', fontWeight: 'bold' }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #F0F0F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#262626', marginBottom: '8px' }}
                />
                <Area type="monotone" name="Truy cập hợp lệ" dataKey="access" stroke="#4680FF" strokeWidth={3} fillOpacity={1} fill="url(#colorAccess)" />
                <Area type="monotone" name="Từ chối/Rủi ro" dataKey="alerts" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorAlerts)" />
              </AreaChart>
            </ResponsiveContainer>
           </div>
        </Card>

        {/* Action Panel & Overview */}
        <div className="space-y-6">
           {/* Zone info */}
           <Card className="bg-[#F8F9FA] border-none shadow-sm flex items-center justify-between p-6">
              <div className="space-y-1">
                <p className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Khu vực kiểm soát (Zones)</p>
                <p className="text-2xl font-bold text-[#262626] font-sans">{totalZones}</p>
              </div>
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-[#4680FF] shadow-sm">
                 <MapPin size={24} />
              </div>
           </Card>

           <Card title="Operational Desk" description="Critical system interventions" className="bg-[#F0F4FF]/30 border-[#4680FF]/10 h-full">
              <div className="space-y-4">
                 <button className="w-full h-12 bg-[#4680FF] text-white rounded-none font-bold uppercase text-[10px] tracking-widest shadow-lg shadow-[#4680FF]/20 hover:bg-[#004AEB] transition-all flex items-center justify-center space-x-2">
                    <RefreshCw size={14} />
                    <span>Reboot MQTT Cluster</span>
                 </button>
                 <button className="w-full h-12 bg-white text-[#262626] border border-[#F0F0F0] rounded-none font-bold uppercase text-[10px] tracking-widest hover:border-[#4680FF] transition-all flex items-center justify-center space-x-2">
                    <Layers size={14} />
                    <span>Sync Node Configs</span>
                 </button>
                 <button className="w-full h-12 bg-transparent text-red-500 border border-red-100 rounded-none font-bold uppercase text-[10px] tracking-widest hover:bg-red-50 hover:border-red-200 transition-all flex items-center justify-center space-x-2">
                    <Zap size={14} />
                    <span>Emergency Stop</span>
                 </button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
