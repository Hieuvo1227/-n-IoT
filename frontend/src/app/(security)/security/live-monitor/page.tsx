'use client';

import React, { useEffect, useState } from 'react';
import useSWR from 'swr';
import { ShieldAlert, User, MapPin, Clock, BadgeCheck, Activity, Zap, Search, ShieldX, CheckCircle, MessageSquare, AlertTriangle, ShieldCheck, ShieldOff, RefreshCw } from 'lucide-react';
import io from 'socket.io-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { Modal } from '@/components/shared/Modal';
import apiClient from '@/lib/api-client';

interface AccessLog {
  id: string;
  user_name: string;
  zone_name: string;
  timestamp: string;
  status: 'GRANTED' | 'DENIED' | 'RISK';
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function LiveMonitorPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<AccessLog | null>(null);
  const [isLockdownModalOpen, setIsLockdownModalOpen] = useState(false);
  const [lockdownLoading, setLockdownLoading] = useState(false);

  // Poll stats and lockdown status every 10 seconds
  const { data: statsData, mutate: mutateStats } = useSWR('/stats/overview', fetcher, { refreshInterval: 10000 });
  const { data: lockData, mutate: mutateLock } = useSWR('/access-control/lockdown-status', fetcher, { refreshInterval: 10000 });

  const statsLoading = !statsData || !lockData;
  const todayEntries = statsData?.todayEntries ?? 0;
  const onlineDevices = statsData?.onlineDevices ?? 0;
  const totalDevices = statsData?.totalDevices ?? 0;
  const lockdownStatus = lockData?.is_system_locked ?? false;

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001');
    
    socket.on('live-access', (data: AccessLog) => {
      setLogs(prev => [data, ...prev].slice(0, 50));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const stats = [
    { label: 'Lượt vào hôm nay', value: statsLoading ? '—' : todayEntries.toLocaleString('vi-VN'), icon: <BadgeCheck size={18} />, color: 'text-[#4680FF]' },
    { label: 'Risk Flags', value: logs.filter(l => l.status === 'RISK').length.toString().padStart(2, '0'), icon: <ShieldAlert size={18} />, color: 'text-red-500' },
    { label: 'Thiết bị Online', value: statsLoading ? '—' : `${onlineDevices}/${totalDevices}`, icon: <Zap size={18} />, color: 'text-amber-400' },
  ];

  const handleAcknowledge = (log: AccessLog) => {
    setSelectedAlert(null);
  };

  const executeLockdown = async () => {
    try {
      setLockdownLoading(true);
      await apiClient.post('/access-control/lockdown');
      await mutateLock();
      setIsLockdownModalOpen(false);
    } catch (e) {
      console.error('Lockdown failed', e);
    } finally {
      setLockdownLoading(false);
    }
  };

  const executeUnlock = async () => {
    try {
      setLockdownLoading(true);
      await apiClient.post('/access-control/unlock');
      await mutateLock();
    } catch (e) {
      console.error('Unlock failed', e);
    } finally {
      setLockdownLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('live_monitor' as any) || "Live Security Command"}
        description="Unified real-time feed for zone-wide access monitoring, threat detection, and neural intervention logs."
        portalName="SECURITY"
      >
        {lockdownStatus ? (
          <button 
            onClick={executeUnlock}
            disabled={lockdownLoading}
            className="h-12 px-8 rounded-none flex items-center space-x-3 bg-red-600 text-white shadow-2xl shadow-red-500/50 animate-pulse transition-all disabled:opacity-60"
          >
            {lockdownLoading ? <RefreshCw size={20} className="animate-spin" /> : <ShieldOff size={20} />}
            <div className="text-left">
              <p className="text-[9px] font-bold font-sans uppercase tracking-widest leading-none">System Status</p>
              <p className="text-[11px] font-bold font-sans uppercase italic tracking-tight">HỦY KHÓA</p>
            </div>
          </button>
        ) : (
          <button 
            onClick={() => setIsLockdownModalOpen(true)}
            className="h-12 px-8 rounded-none flex items-center space-x-3 bg-[#F8F9FA] text-red-500 border-2 border-red-100 hover:bg-red-50 shadow-xl shadow-red-500/10 transition-all"
          >
            <ShieldX size={20} />
            <div className="text-left">
              <p className="text-[9px] font-bold font-sans uppercase tracking-widest leading-none">System Status</p>
              <p className="text-[11px] font-bold font-sans uppercase italic tracking-tight">KHÓA KHẨN CẤP</p>
            </div>
          </button>
        )}
      </PageHeader>

      {/* Real-time Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <Card key={idx} className="hover:border-[#4680FF]/30 transition-all group">
             <div className="flex items-center justify-between">
                <div className="space-y-4">
                   <div className={`w-10 h-10 bg-[#F0F4FF] rounded-none flex items-center justify-center transition-transform group-hover:scale-110 ${stat.color}`}>
                      {stat.icon}
                   </div>
                   <div>
                      <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{stat.label}</p>
                      <p className={`text-3xl font-bold font-sans tracking-tight mt-1 ${idx === 1 && parseInt(stat.value) > 0 ? 'text-red-500 animate-pulse' : 'text-[#262626]'}`}>{stat.value}</p>
                   </div>
                </div>
                <div className="h-16 w-px bg-[#F8F9FA]" />
                <div className="text-center pr-4">
                   <p className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-widest">Status</p>
                   <p className="text-[11px] font-bold text-[#BFBFBF] mt-1">{lockdownStatus ? 'SECURED' : 'VERIFIED'}</p>
                </div>
             </div>
          </Card>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
           <div className="flex items-center space-x-3">
              <div className={`w-2 h-2 rounded-full animate-pulse ${lockdownStatus ? 'bg-red-500' : 'bg-emerald-500'}`} />
              <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase tracking-[0.2em] italic">Neural Access Stream</h3>
           </div>
           <div className="text-[10px] font-bold font-sans text-[#4680FF] uppercase tracking-widest">Connected • Live Feed</div>
        </div>

        <Card className="p-0 border-none shadow-sm overflow-hidden">
           <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Personnel</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Zone Identification</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Timestamp</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest text-right">Action / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F9FA]">
                  {logs.map((log) => (
                    <tr key={log.id} className={`group hover:bg-[#F0F4FF]/30 transition-all cursor-pointer ${log.status === 'RISK' ? 'bg-red-50/50' : ''}`}>
                      <td className="px-8 py-5">
                         <div className="flex items-center space-x-4">
                            <div className={`w-9 h-9 rounded-none flex items-center justify-center text-xs font-bold font-sans p-0.5 border ${
                              log.status === 'GRANTED' ? 'bg-[#F0F4FF] text-[#4680FF] border-[#4680FF]/10' : 
                              log.status === 'RISK' ? 'bg-red-100 text-red-600 border-red-200 animate-pulse' : 
                              'bg-red-50 text-red-500 border-red-100'
                            }`}>
                               {log.user_name.charAt(0)}
                            </div>
                            <span className="text-sm font-bold text-[#262626]">{log.user_name}</span>
                         </div>
                      </td>
                      <td className="px-8 py-5">
                         <div className="flex items-center space-x-2 text-[#8C8C8C]">
                            <MapPin size={12} className="text-[#4680FF]" />
                            <span className="text-[11px] font-bold uppercase tracking-tight">{log.zone_name}</span>
                         </div>
                      </td>
                      <td className="px-8 py-5 text-mono text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">
                         {log.timestamp}
                      </td>
                      <td className="px-8 py-5 text-right">
                         {log.status === 'RISK' ? (
                            <button 
                              onClick={() => setSelectedAlert(log)}
                              className="px-4 py-2 bg-red-600 text-white rounded-none text-[9px] font-bold font-sans uppercase tracking-widest shadow-lg shadow-red-500/20 hover:scale-105 transition-all"
                            >
                               Resolve Threat
                            </button>
                         ) : (
                            <span className={`px-3 py-1 rounded-none text-[9px] font-bold font-sans uppercase tracking-widest border ${
                              log.status === 'GRANTED' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-red-50 text-red-600 border-red-100'
                            }`}>
                              {log.status === 'GRANTED' ? 'Authorized' : 'Denial'}
                            </span>
                         )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
           </div>
        </Card>
      </div>

      {/* Alert Resolution Modal */}
      <Modal 
        isOpen={!!selectedAlert} 
        onClose={() => setSelectedAlert(null)}
        title="Threat Resolution"
      >
         <div className="p-6 space-y-8">
            <div className="flex items-center space-x-6 p-6 bg-red-50 rounded-none border border-red-100">
               <div className="w-16 h-16 bg-red-100 text-red-600 rounded-none flex items-center justify-center">
                  <AlertTriangle size={32} />
               </div>
               <div>
                  <p className="text-[10px] font-bold font-sans text-red-400 uppercase tracking-widest mb-1">Unidentified Access Attempt</p>
                  <p className="text-xl font-bold font-sans text-[#262626] uppercase italic leading-none">{selectedAlert?.user_name}</p>
                  <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight mt-1">Zone: {selectedAlert?.zone_name} • {selectedAlert?.timestamp}</p>
               </div>
            </div>

            <div className="space-y-4">
               <div className="space-y-2">
                  <label className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-widest ml-1">Resolution Intelligence</label>
                  <textarea 
                    placeholder="Enter visual confirmation details or intervention notes..." 
                    className="w-full h-32 p-4 bg-[#F8F9FA] border-none rounded-none text-sm font-medium placeholder-[#BFBFBF] focus:ring-4 focus:ring-[#4680FF]/5 transition-all outline-none resize-none"
                  />
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => handleAcknowledge(selectedAlert!)}
                    className="h-14 bg-[#262626] text-white rounded-none font-bold font-sans uppercase text-[10px] tracking-widest hover:bg-black transition-all flex items-center justify-center space-x-2"
                  >
                     <CheckCircle size={16} />
                     <span>False Alarm</span>
                  </button>
                  <button 
                    onClick={() => handleAcknowledge(selectedAlert!)}
                    className="h-14 bg-red-600 text-white rounded-none font-bold font-sans uppercase text-[10px] tracking-widest hover:bg-red-700 transition-all flex items-center justify-center space-x-2 shadow-xl shadow-red-500/20"
                  >
                     <ShieldAlert size={16} />
                     <span>Log Violation</span>
                  </button>
               </div>
            </div>
         </div>
      </Modal>

      {/* Emergency Lockdown Modal */}
      <Modal 
        isOpen={isLockdownModalOpen} 
        onClose={() => setIsLockdownModalOpen(false)}
        title="Emergency Protocol Activation"
      >
         <div className="p-8 text-center space-y-8">
            <div className="w-24 h-24 bg-red-50 text-red-600 rounded-none flex items-center justify-center mx-auto border-4 border-red-100 animate-pulse">
               <Zap size={48} />
            </div>
            
            <div className="space-y-2">
               <h3 className="text-2xl font-bold font-sans text-[#262626] uppercase italic tracking-tight">Activate Global Lockdown?</h3>
               <p className="text-xs font-medium text-[#8C8C8C] px-6">This action will immediately disable ALL RFID readers and lock all electromagnetic doors across all zones. High-level security PIN required.</p>
            </div>

            <div className="space-y-4">
               <input 
                 type="password" 
                 placeholder="Enter Security Supervisor PIN" 
                 className="w-full h-16 bg-[#F8F9FA] border-none rounded-none text-center text-xl font-bold font-sans tracking-[1em] placeholder:tracking-normal placeholder:text-xs placeholder:font-bold font-sans placeholder:uppercase"
               />
               <button 
                 onClick={executeLockdown}
                 className="w-full h-16 bg-red-600 text-white rounded-none font-bold font-sans uppercase tracking-[0.3em] text-[11px] shadow-2xl shadow-red-500/30 hover:bg-red-700 transition-all active:scale-95"
               >
                  Authorize System Lockdown
               </button>
               <button 
                 onClick={() => setIsLockdownModalOpen(false)}
                 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest hover:text-[#262626] transition-colors"
               >
                  Abort Protocol
               </button>
            </div>
         </div>
      </Modal>
    </div>
  );
}
