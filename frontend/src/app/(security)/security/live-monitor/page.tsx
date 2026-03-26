'use client';

import React, { useEffect, useState, useRef } from 'react';
import useSWR from 'swr';
import { ShieldAlert, User, MapPin, BadgeCheck, Zap, ShieldX, RefreshCw, Activity } from 'lucide-react';
import io from 'socket.io-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';
import { useSound } from '@/hooks';
import { FloorPlanMap } from '@/components/shared/FloorPlanMap';

interface AccessEvent {
  user_id: string | null;
  user_name: string | null;
  avatar_url?: string | null;
  device_id: string;
  zone_name: string | null;
  status: 'GRANTED' | 'DENIED';
  timestamp: string;
  risk_score: number;
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function LiveMonitorPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { playSuccess, playCritical } = useSound();
  const [logs, setLogs] = useState<AccessEvent[]>([]);
  const [lockdownStatus, setLockdownStatus] = useState(false);
  const [lockdownLoading, setLockdownLoading] = useState(false);
  const [activeAlarms, setActiveAlarms] = useState<string[]>([]);

  // Poll stats every 10 seconds
  const { data: statsData } = useSWR('/stats/overview', fetcher, { refreshInterval: 10000 });

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001');
    
    socket.on('live-feed', (data: AccessEvent) => {
      // PERFORMANCE FIX: Limit to 50 latest items to prevent DOM bloat
      setLogs(prev => [data, ...prev].slice(0, 50));

      // ── Sound & Haptic Feedback ─────────────────────
      if (data.risk_score >= 75 || data.status === 'DENIED') {
        playCritical();
        // Haptic vibration: pulse pattern for critical events
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([200, 100, 200]);
        }
        
        // Add to active alarms list for the UI Map (decay after 5s)
        if (data.zone_name) {
          const zn = data.zone_name;
          setActiveAlarms(prev => [...new Set([...prev, zn])]);
          setTimeout(() => {
            setActiveAlarms(prev => prev.filter(z => z !== zn));
          }, 5000);
        }
      } else if (data.status === 'GRANTED') {
        playSuccess();
      }
    });

    socket.on('system-lockdown', (data: { locked: boolean }) => {
      setLockdownStatus(data.locked);
    });

    return () => {
      socket.disconnect();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const executeUnlock = async () => {
    if (!confirm(t('confirm_unlock_lockdown' as any))) return;
    try {
      setLockdownLoading(true);
      await apiClient.post('/access-control/unlock');
      setLockdownStatus(false);
      toast({ title: t('security_restored' as any), message: t('lockdown_lifted_msg' as any), variant: 'success' });
    } catch (e) {
      toast({ title: t('error' as any), message: t('unlock_failed' as any), variant: 'error' });
    } finally {
      setLockdownLoading(false);
    }
  };

  return (
    <div className={`space-y-6 min-h-screen pb-20 transition-colors duration-500 ${lockdownStatus ? 'bg-red-50/30' : ''}`}>
      {lockdownStatus && (
        <div className="fixed top-0 left-0 right-0 z-[9999] bg-red-600 text-white animate-in slide-in-from-top duration-500 shadow-2xl">
          <div className="px-8 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <ShieldX size={20} className="animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-widest">{t('lockdown_active_warning' as any)}</p>
            </div>
            <button onClick={executeUnlock} className="bg-white text-red-600 px-4 py-1 text-[10px] font-bold uppercase hover:bg-red-50 transition-all">{t('deactivate_lockdown' as any)}</button>
          </div>
        </div>
      )}

      <PageHeader 
        title={t('live_monitor_center_title' as any)}
        description={t('live_monitor_center_desc' as any)}
        portalName="SECURITY"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:border-[#4680FF]/30 transition-all group">
           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('today_entries_kpi' as any)}</p>
                 <p className="text-3xl font-bold text-[#262626] tracking-tight">{statsData?.todayEntries || 0}</p>
              </div>
              <BadgeCheck size={24} className="text-[#4680FF] opacity-20" />
           </div>
        </Card>
        <Card className="hover:border-red-500/30 transition-all group">
           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">{t('active_alerts_kpi' as any)}</p>
                 <p className="text-3xl font-bold text-red-600 tracking-tight">{statsData?.recentAlerts?.length || 0}</p>
              </div>
              <ShieldAlert size={24} className="text-red-500 opacity-20" />
           </div>
        </Card>
        <Card className="hover:border-amber-500/30 transition-all group">
           <div className="flex items-center justify-between">
              <div className="space-y-2">
                 <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">{t('node_connectivity_kpi' as any)}</p>
                 <p className="text-3xl font-bold text-[#262626] tracking-tight">{statsData?.onlineDevices || 0}/{statsData?.totalDevices || 0}</p>
              </div>
              <Zap size={24} className="text-amber-500 opacity-20" />
           </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SVG Floor Plan */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center space-x-3">
              <MapPin size={12} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold text-[#262626] uppercase tracking-[0.2em]">{t('realtime_floor_plan' as any)}</h3>
            </div>
          </div>
          <FloorPlanMap alarmedZones={activeAlarms} />
        </div>

        {/* Text Feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
             <div className="flex items-center space-x-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-[11px] font-bold text-[#262626] uppercase tracking-[0.2em] italic">{t('personnel_feed_title' as any)}</h3>
             </div>
             <div className="flex items-center text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">
               <Activity size={12} className="mr-2" /> {t('monitoring_in_progress' as any)}
             </div>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-[#E1E8ED] scrollbar-track-transparent">
            {logs.length === 0 ? (
              <div className="p-20 text-center border border-dashed border-[#F0F0F0] text-[#BFBFBF] font-bold uppercase tracking-widest">{t('waiting_for_feed' as any)}</div>
            ) : (
            logs.map((log, idx) => (
              <div 
                key={`${log.timestamp}-${idx}`} 
                className={`flex items-center justify-between p-4 bg-white border-l-4 transition-all animate-in slide-in-from-right duration-500 ${
                  log.status === 'GRANTED' ? 'border-emerald-500 hover:bg-emerald-50/30' : 'border-red-600 hover:bg-red-50/30'
                } group shadow-sm`}
              >
                <div className="flex items-center space-x-6">
                   <div className="relative">
                      <div className="w-12 h-12 bg-[#F8F9FA] rounded-none overflow-hidden border border-[#F0F0F0] flex items-center justify-center">
                        {log.avatar_url ? (
                          <img src={log.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <User size={20} className="text-[#BFBFBF]" />
                        )}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                        log.status === 'GRANTED' ? 'bg-emerald-500' : 'bg-red-600'
                      }`} />
                   </div>
                   <div>
                      <h4 className="text-sm font-bold text-[#262626] uppercase tracking-tight">{log.user_name || t('unidentified_id' as any)}</h4>
                      <div className="flex items-center space-x-3 mt-1">
                         <div className="flex items-center space-x-1 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tighter">
                            <MapPin size={10} className="text-[#4680FF]" />
                            <span>{log.zone_name || t('external_node' as any)}</span>
                         </div>
                         <span className="text-[10px] font-bold text-[#BFBFBF] italic">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                   </div>
                </div>

                <div className="flex flex-col items-end space-y-2">
                   <span className={`px-4 py-1 text-[9px] font-bold uppercase tracking-[0.2em] ${
                     log.status === 'GRANTED' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                   }`}>
                      {log.status === 'GRANTED' ? t('authenticated' as any) : t('denied' as any)}
                   </span>
                   {log.risk_score > 0 && (
                     <span className="text-[8px] font-bold text-red-400 uppercase tracking-widest">{t('risk_points' as any)}: {log.risk_score}%</span>
                   )}
                </div>
              </div>
            )))}
          </div>
        </div>
      </div>
    </div>
  );
}
