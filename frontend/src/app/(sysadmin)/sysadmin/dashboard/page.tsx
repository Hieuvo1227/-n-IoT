'use client';

import React, { useState } from 'react';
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
  Loader2
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import apiClient from '@/lib/api-client';
import { SkeletonCard, Skeleton } from '@/components/shared/Skeleton';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function SysAdminDashboard() {
  const { t } = useTranslation();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [isEmergencyLoading, setIsEmergencyLoading] = useState(false);
  
  // SWR automatically handles caching, revalidation, and retry on error
  const { data, error, isLoading, mutate } = useSWR('/stats/overview', fetcher, {
    refreshInterval: 10000, // Revalidate every 10 seconds
  });

  if (error) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4 text-red-500">
        <ShieldAlert size={48} className="animate-pulse" />
        <p className="text-sm font-bold uppercase tracking-widest">{t('connectivity_error_title' as any)}</p>
        <button onClick={() => mutate()} className="text-[10px] text-[#4680FF] underline mt-2">{t('retry_btn' as any)}</button>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Metric cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 p-6 bg-white border border-[#F0F0F0]">
            <Skeleton className="h-4 w-40 mb-2" />
            <Skeleton className="h-3 w-56 mb-6" />
            <Skeleton className="h-[300px] w-full" />
          </div>
          <div className="space-y-6">
            <div className="p-6 bg-white border border-[#F0F0F0]">
              <Skeleton className="h-4 w-36 mb-2" />
              <Skeleton className="h-3 w-48 mb-4" />
              <Skeleton className="h-[280px] w-full" />
            </div>
            <div className="p-6 bg-white border border-[#F0F0F0] space-y-3">
              <Skeleton className="h-4 w-32 mb-4" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }


  const { totalUsers, totalDevices, totalZones, onlineDevices, pendingAlerts, todayEntries, trends, recentAlerts, zoneHeatmap } = data;
  const COLORS = ['#4680FF', '#1890FF', '#004AEB', '#85A5FF', '#ADC6FF'];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <PageHeader 
        title={t('sysadmin_dash_title' as any)} 
        description={t('sysadmin_dash_desc' as any)}
        portalName={t('sysadmin_portal_name' as any)}
      />
      
      {/* Rest of the metrics grid remains the same... */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-blue-50 rounded-none text-[#4680FF]">
                 <Users size={20} />
              </div>
              <span className="text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-widest">{t('active_status' as any)}</span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{totalUsers.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">{t('total_users_kpi' as any)}</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-indigo-50 rounded-none text-indigo-500">
                 <Cpu size={20} />
              </div>
              <span className={`text-[10px] font-bold font-sans uppercase tracking-widest ${onlineDevices === totalDevices ? 'text-emerald-500' : 'text-amber-500'}`}>
                {onlineDevices} {t('online_status' as any)}
              </span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{totalDevices.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">{t('total_nodes_kpi' as any)}</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-emerald-50 rounded-none text-emerald-500">
                 <Activity size={20} />
              </div>
              <span className="text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-widest">{t('today_stat' as any)}</span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{todayEntries.toLocaleString()}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">{t('valid_entries_kpi' as any)}</div>
           </div>
        </Card>

        <Card className="p-6 border-[#F0F0F0]">
           <div className="flex items-start justify-between">
              <div className="p-3 bg-red-50 rounded-none text-red-500">
                 <ShieldAlert size={20} />
              </div>
              <span className={`text-[10px] font-bold font-sans uppercase tracking-widest ${pendingAlerts > 0 ? 'text-red-500 animate-pulse' : 'text-emerald-500'}`}>
                {pendingAlerts > 0 ? t('needs_processing' as any) : t('safe_status' as any)}
              </span>
           </div>
           <div className="mt-6">
              <div className="text-3xl font-bold font-sans text-[#262626] tracking-tight">{pendingAlerts}</div>
              <div className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">{t('pending_alerts_kpi_desc' as any)}</div>
           </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trend Chart (Recharts) */}
        <Card title={t('traffic_analysis_title' as any)} description={t('traffic_analysis_desc' as any)} className="lg:col-span-2">
           <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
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
                <Area type="monotone" name={t('valid_access_label' as any)} dataKey="access" stroke="#4680FF" strokeWidth={3} fillOpacity={1} fill="url(#colorAccess)" />
                <Area type="monotone" name={t('denied_risk_label' as any)} dataKey="alerts" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorAlerts)" />
              </AreaChart>
            </ResponsiveContainer>
           </div>
        </Card>

        {/* Action Panel & Heatmap */}
        <div className="space-y-6 lg:col-span-1">
           <Card title={t('zone_intelligence_title' as any)} description={t('zone_intelligence_desc' as any)} className="border-none shadow-sm relative overflow-hidden bg-white">
              <div className="h-[280px] mt-4">
                 <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                    <BarChart data={zoneHeatmap} layout="vertical" margin={{ left: 10, right: 30, top: 0, bottom: 0 }}>
                       <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                       <XAxis type="number" hide />
                       <YAxis 
                         dataKey="zone" 
                         type="category" 
                         axisLine={false} 
                         tickLine={false} 
                         tick={{ fill: '#8C8C8C', fontSize: 10, fontWeight: 'bold' }}
                         width={100}
                       />
                       <Tooltip 
                        cursor={{ fill: '#F0F4FF' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                       />
                       <Bar 
                         dataKey="count" 
                         fill="#4680FF" 
                         radius={[0, 4, 4, 0]} 
                         barSize={24}
                       >
                         {zoneHeatmap.map((entry: any, index: number) => (
                           <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
              <div className="mt-4 flex items-center justify-between px-2">
                 <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('live_data_stream' as any)}</span>
                 </div>
                 <span className="text-[10px] font-bold text-[#4680FF] uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded">{t('ai_analysis' as any)}</span>
              </div>
            </Card>
         </div>
      </div>
    </div>
  );
}
