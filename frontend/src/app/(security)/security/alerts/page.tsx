'use client';

import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  CheckCircle2, 
  AlertOctagon, 
  Info, 
  Search, 
  Filter, 
  MessageSquare, 
  Download,
  AlertTriangle,
  History,
  Terminal,
  ChevronRight,
  UserCheck,
  RefreshCw
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

import useSWR from 'swr';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function SecurityAlertsPage() {
  const { t } = useTranslation();
  const [activeAlert, setActiveAlert] = useState<any>(null);
  const [resolving, setResolving] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');

  const { data: alertsData, error, isLoading: loading, mutate } = useSWR('/alerts?page=1&limit=50', fetcher, { refreshInterval: 5000 });
  const alerts = Array.isArray(alertsData) ? alertsData : alertsData?.items || alertsData?.data || [];

  const handleResolve = async (id: string) => {
    try {
      setResolving(id);
      await apiClient.patch(`/alerts/${id}/resolve`, { resolution_note: resolutionNote || 'Resolved by operator' });
      // Clear selection if resolved
      if (activeAlert?.id === id || activeAlert?._id === id) setActiveAlert(null);
      // Immediately refetch new data
      await mutate();
      setResolutionNote('');
    } catch (e) {
      console.error('Failed to resolve alert', e);
    } finally {
      setResolving('');
    }
  };

  const filteredAlerts = alerts.filter((alert: any) => {
    const title = alert.title || alert.alert_type || '';
    const zone = alert.zone_name || alert.zone || '';
    const desc = alert.description || alert.message || '';
    const matchesSearch = 
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      desc.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = levelFilter === 'ALL' || (alert.level || alert.severity) === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const getAlertId = (a: any) => a._id || a.id;
  const getAlertTitle = (a: any) => a.title || a.alert_type || 'Unknown Alert';
  const getAlertZone = (a: any) => a.zone_name || a.zone || '—';
  const getAlertLevel = (a: any) => a.level || a.severity || 'INFO';
  const getAlertDesc = (a: any) => a.description || a.message || '';
  const getAlertTime = (a: any) => a.createdAt || a.time ? new Date(a.createdAt || a.time).toLocaleTimeString('vi-VN') : '—';

  const getAlertStyle = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'bg-red-50 text-red-600 border-red-100/50';
      case 'WARNING': return 'bg-amber-50 text-amber-600 border-amber-100/50';
      default: return 'bg-blue-50 text-[#4680FF] border-blue-100/50';
    }
  };

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title={t('alerts' as any) || "Alert Handling Desk"}
        description="Live tactical interface for threat response and security event mitigation. 24/7 Monitoring active."
        portalName="SECURITY"
      >
        <Button variant="ghost" className="h-12 border-[#F0F0F0] font-bold font-sans uppercase text-[10px] tracking-[0.3em] px-8 rounded-none shadow-sm group">
           <Download size={18} className="mr-2 text-[#8C8C8C] group-hover:text-red-500 transition-colors" />
           {t('export' as any) || 'Export Brief'}
        </Button>
      </PageHeader>

      {/* Main Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-0">
        {/* Left: Alerts List */}
        <div className="lg:col-span-7 flex flex-col space-y-6 overflow-hidden">
          {/* List Controls */}
          <div className="bg-white border border-[#F0F0F0] p-4 rounded-none flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="relative flex-1 w-full max-w-sm">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
              <input 
                type="text" 
                placeholder="Search alerts active in zone..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F8F9FA] border-none rounded-none pl-12 pr-6 py-3 text-[11px] font-bold tracking-widest uppercase outline-none focus:ring-1 focus:ring-red-500/30 transition-all placeholder:text-[#BFBFBF]" 
              />
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={() => setLevelFilter('CRITICAL')}
                className={`h-10 px-6 rounded-none text-[10px] font-bold font-sans uppercase tracking-widest transition-all ${levelFilter === 'CRITICAL' ? 'bg-red-600 text-white shadow-lg shadow-red-500/20' : 'bg-[#F8F9FA] text-[#8C8C8C] hover:bg-red-50 hover:text-red-500'}`}
              >
                CRITICAL
              </button>
              <button 
                onClick={() => setLevelFilter('WARNING')}
                className={`h-10 px-6 rounded-none text-[10px] font-bold font-sans uppercase tracking-widest transition-all ${levelFilter === 'WARNING' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-[#F8F9FA] text-[#8C8C8C] hover:bg-amber-50 hover:text-amber-500'}`}
              >
                WARNING
              </button>
              <button 
                onClick={() => setLevelFilter('ALL')}
                className={`h-10 px-6 rounded-none text-[10px] font-bold font-sans uppercase tracking-widest transition-all ${levelFilter === 'ALL' ? 'bg-[#262626] text-white shadow-lg shadow-gray-200/50' : 'bg-[#F8F9FA] text-[#8C8C8C] hover:bg-white hover:text-[#262626] border border-transparent hover:border-[#F0F0F0]'}`}
              >
                ALL
              </button>
            </div>
          </div>

          {/* Scrolling List */}
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="h-28 bg-white border border-[#F0F0F0] animate-pulse" />
              ))
            ) : filteredAlerts.length === 0 ? (
               <div className="py-20 bg-white border border-[#F0F0F0] rounded-none flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 bg-[#F8F9FA] rounded-none flex items-center justify-center text-[#BFBFBF]">
                     <ShieldAlert size={32} />
                  </div>
                  <p className="text-sm font-bold text-[#8C8C8C] uppercase tracking-widest">Không có cảnh báo nào.</p>
               </div>
            ) : filteredAlerts.map((alert: any) => (
              <div 
                key={getAlertId(alert)} 
                onClick={() => setActiveAlert(alert)}
                className={`group p-6 bg-white border rounded-none cursor-pointer transition-all duration-300 relative overflow-hidden h-fit
                  ${activeAlert && getAlertId(activeAlert) === getAlertId(alert)
                    ? 'border-[#4680FF]/30 bg-blue-50/20 shadow-xl shadow-blue-500/10' 
                    : 'border-[#F0F0F0] hover:border-[#4680FF]/20 hover:shadow-lg hover:shadow-gray-200/50 hover:-translate-y-1'
                  }`}
              >
                {activeAlert && getAlertId(activeAlert) === getAlertId(alert) && (
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#4680FF]" />
                )}
                
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-5">
                    <div className={`p-4 rounded-none border transition-colors ${getAlertStyle(getAlertLevel(alert))}`}>
                      <ShieldAlert size={24} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <h3 className="font-bold font-sans text-[#262626] tracking-widest uppercase text-sm italic">{getAlertTitle(alert)}</h3>
                        <span className={`px-3 py-1 rounded-none text-[9px] font-bold font-sans tracking-widest border uppercase ${getAlertStyle(getAlertLevel(alert))}`}>
                          {getAlertLevel(alert)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">
                        <span className="flex items-center text-red-600">
                          <span className="h-2 w-2 rounded-full bg-red-600 mr-2 animate-pulse shadow-sm shadow-red-500/50" />
                          ZONE: {getAlertZone(alert)}
                        </span>
                        <span className="flex items-center">
                          <History size={14} className="mr-2 opacity-50" />
                          {getAlertTime(alert)}
                        </span>
                      </div>
                      <p className="text-xs text-[#8C8C8C] font-semibold mt-3 leading-relaxed max-w-md">{getAlertDesc(alert)}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-4">
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleResolve(getAlertId(alert)); }}
                      disabled={resolving === getAlertId(alert)}
                      className="h-10 w-10 bg-[#F8F9FA] hover:bg-emerald-500 hover:text-white rounded-none flex items-center justify-center transition-all border border-transparent hover:border-emerald-100 shadow-sm active:scale-90 group/btn disabled:opacity-50"
                    >
                      {resolving === getAlertId(alert) 
                        ? <RefreshCw size={14} className="animate-spin text-[#8C8C8C]" />
                        : <CheckCircle2 size={18} className="text-[#BFBFBF] group-hover/btn:text-white" />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Investigation Console */}
        <div className="lg:col-span-5 relative">
          <Card className="h-full bg-white border-[#F0F0F0] rounded-none p-10 flex flex-col shadow-2xl shadow-gray-200/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
              <AlertTriangle size={240} className="text-[#4680FF]" />
            </div>

            {activeAlert ? (
              <div className="space-y-10 relative z-10 flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-6">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-red-50 rounded-none">
                      <Terminal size={18} className="text-red-600" />
                    </div>
                    <h2 className="text-[10px] font-bold font-sans text-red-600 uppercase tracking-[0.4em]">Investigation Console</h2>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-3xl font-bold font-sans text-[#262626] leading-tight tracking-tight italic uppercase underline decoration-[#4680FF]/20 decoration-8 underline-offset-4">{activeAlert.title}</h3>
                    <p className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#F0F0F0] pl-4">Incident ID: EV-{activeAlert.id}992-K</p>
                  </div>
                </div>

                <div className="space-y-8 flex-1">
                  <div className="p-6 bg-[#F8F9FA] rounded-none border border-[#F0F0F0] space-y-5">
                    <div className="flex items-center justify-between text-[#262626]">
                      <div className="flex items-center space-x-3">
                        <MessageSquare size={16} className="text-[#4680FF]" />
                        <span className="text-[10px] font-bold font-sans uppercase tracking-[0.2em]">Operator Protocol</span>
                      </div>
                      <span className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest italic">Character limit: 500</span>
                    </div>
                    <textarea 
                      value={resolutionNote}
                      onChange={e => setResolutionNote(e.target.value)}
                      className="w-full h-40 bg-white border border-[#F0F0F0] rounded-2xl p-5 text-xs text-[#262626] font-bold focus:ring-2 focus:ring-[#4680FF]/20 outline-none transition-all placeholder:text-[#BFBFBF] shadow-inner"
                      placeholder="Nhập ghi chú xử lý cảnh báo..."
                    ></textarea>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Button 
                      onClick={() => handleResolve(getAlertId(activeAlert))}
                      disabled={resolving === getAlertId(activeAlert)}
                      className="h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-sans uppercase tracking-widest text-[10px] rounded-none shadow-xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center space-x-2"
                    >
                      {resolving === getAlertId(activeAlert) ? <RefreshCw size={14} className="animate-spin mr-2" /> : <CheckCircle2 size={16} className="mr-2" />}
                      <span>Xử lý & Đóng</span>
                    </Button>
                    <Button variant="secondary" onClick={() => setActiveAlert(null)} className="h-14 border-[#F0F0F0] text-[#8C8C8C] hover:text-[#262626] bg-transparent font-bold font-sans uppercase tracking-widest text-[10px] rounded-none active:scale-95 transition-all">
                      Bỏ qua
                    </Button>
                  </div>
                </div>

                <div className="pt-8 border-t border-[#F8F9FA] flex items-center justify-between">
                  <div className="flex items-center space-x-4 group cursor-pointer p-2 hover:bg-[#F8F9FA] rounded-none transition-all">
                    <div className="h-12 w-12 rounded-none border-2 border-white bg-[#F0F4FF] flex items-center justify-center overflow-hidden shadow-sm ring-4 ring-blue-50/50">
                      <img src="https://i.pravatar.cc/100?img=52" alt="Operator" className="opacity-80 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-tight">On-Site Responder</p>
                      <p className="text-[11px] font-bold font-sans text-[#262626] tracking-widest uppercase italic">SEC-DELTA-9</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 px-4 py-2 bg-emerald-50 rounded-none border border-emerald-100/50 text-emerald-600">
                    <UserCheck size={14} />
                    <span className="text-[9px] font-bold font-sans uppercase tracking-widest">Available</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-8 animate-in zoom-in-95 duration-700">
                <div className="relative">
                  <div className="h-32 w-32 bg-[#F8F9FA] rounded-none flex items-center justify-center border-4 border-white shadow-xl shadow-gray-200/50">
                    <AlertTriangle size={48} className="text-[#BFBFBF]/40" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 h-12 w-12 bg-white rounded-none flex items-center justify-center shadow-lg border border-[#F0F0F0]">
                    <ShieldAlert size={20} className="text-red-500/50" />
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-bold font-sans text-[#262626] uppercase tracking-[0.4em] italic underline decoration-red-500/20 decoration-4">Monitoring Idle</p>
                  <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest px-12 leading-relaxed">Select a critical or warning event from the triage feed to initiate tactical response protocol</p>
                </div>
                <Button variant="secondary" className="h-12 border-[#F0F0F0] text-[#BFBFBF] font-bold font-sans uppercase text-[9px] tracking-[0.3em] px-8 rounded-none opacity-50 cursor-not-allowed">
                  Awaiting Input
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
