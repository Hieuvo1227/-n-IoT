'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Search, Filter, History, ChevronRight, FileSearch, Trash2, Download, WifiOff, Clock, X, Terminal, Cpu, User as UserIcon, Globe } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { SkeletonTableRow } from '@/components/shared/Skeleton';
import { useDebounce } from '@/hooks';

export default function AuditLogsPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [filters, setFilters] = useState({
    actor: '',
    role: '',
    start: '',
    end: '',
    method: '',
    status: '',
  });
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  // Debounce the actor search — only fire API when user stops typing for 500ms
  const debouncedActor = useDebounce(filters.actor, 500);

  const fetchLogs = async () => {
     try {
       setLoading(true);
       const params = new URLSearchParams();
       if (filters.actor) params.append('actor', filters.actor);
       if (filters.role) params.append('role', filters.role);
       if (filters.start) params.append('start', filters.start);
       if (filters.end) params.append('end', filters.end);
       if (filters.method) params.append('method', filters.method);
       if (filters.status) params.append('status', filters.status);
       params.append('page', currentPage.toString());
       params.append('limit', '10');

       const res = await apiClient.get(`/audit/logs?${params.toString()}`);
       setLogs(res.data.data);
       setTotalPages(res.data.totalPages);
       setTotalLogs(res.data.total);
     } catch (e) {
       console.error('Failed to fetch audit ledger', e);
     } finally {
       setLoading(false);
     }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedActor, filters.role, filters.method, filters.status]);

  useEffect(() => {
    fetchLogs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedActor, filters.role, filters.method, filters.status, currentPage]); // Auto-fetch when debounced actor, selects or page change

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const renderRoleLabel = (role: any) => {
    if (!role) return 'GUEST';
    if (typeof role === 'object') return role.role_name || 'UNKNOWN';
    return String(role);
  };

  const getEventDescription = (log: any) => {
    // Phase 5 priority: Action description from backend if exists
    if (log.action_description) {
      return log.action_description;
    }

    const { method, endpoint, payload } = log;
    const name = payload?.full_name || payload?.name || payload?.label || payload?.zone_name || '';

    if (endpoint.includes('/api/users')) {
      if (method === 'POST') return `${t('create' as any)}: ${name || t('personnel_unit' as any)}`;
      if (method === 'DELETE') return `${t('revoke' as any)}: ${name || t('account_settings' as any)}`;
      if (method === 'PATCH') return `${t('update_identity' as any)}: ${name}`;
    }
    
    if (endpoint.includes('/api/settings')) {
      if (endpoint.includes('/purge-logs')) return t('purge' as any);
      if (method === 'PATCH') return t('system_settings' as any);
    }

    if (endpoint.includes('/api/roles')) {
      if (method === 'POST') return `${t('create' as any)} ${t('role' as any)}: ${name}`;
      if (method === 'DELETE') return t('purge' as any);
      if (method === 'PATCH') return `${t('save_changes' as any)}: ${name}`;
    }

    if (endpoint.includes('/api/zones')) {
      if (method === 'POST') return `${t('create_zone_title' as any)}: ${name}`;
      if (method === 'DELETE') return `${t('delete_btn' as any)}: ${name}`;
      if (method === 'PATCH') return `${t('edit_zone_title' as any)}: ${name}`;
    }

    if (endpoint.includes('/api/nodes')) {
       if (method === 'POST') return `${t('create' as any)} Node: ${name}`;
       if (method === 'DELETE') return `${t('revoke' as any)} Node: ${name}`;
       if (method === 'PATCH') return `Update Node: ${name}`;
    }

    if (endpoint.includes('/api/access-requests')) {
       if (endpoint.includes('/status')) return t('access_requests' as any);
       if (method === 'POST') return t('access_requests' as any);
    }

    if (endpoint.includes('/api/auth/login')) return t('sign_in' as any);

    return `${method} ${endpoint.split('/')[2] || t('portal_env' as any)}`;
  };

  const getStatusLabel = (code: number) => {
    if (code >= 200 && code < 300) return t('success_label' as any);
    if (code === 401) return t('auth_error_label' as any);
    if (code === 403) return t('denied_label' as any);
    if (code === 404) return t('not_found_label' as any);
    if (code >= 400 && code < 500) return t('bad_request_label' as any);
    return t('system_error_label' as any);
  };

  const formatPayload = (payload: any) => {
    if (!payload || JSON.stringify(payload) === '{}') return t('no_detailed_data' as any);
    
    const keyMap: Record<string, string> = {
      status: t('payload_status' as any),
      admin_comment: t('payload_comment' as any),
      full_name: t('payload_name' as any),
      email: t('payload_email' as any),
      role_name: t('payload_role' as any),
      zone_name: t('payload_zone' as any),
      risk_level: t('payload_risk' as any),
      reason: t('payload_reason' as any)
    };

    const valueMap: Record<string, string> = {
      'APPROVED': t('val_approved' as any),
      'REJECTED': t('val_rejected' as any),
      'PENDING': t('val_pending' as any),
      'ACTIVE': t('val_active' as any),
      'INACTIVE': t('val_inactive' as any)
    };

    const formatEntry = (k: string, v: any) => {
      const label = keyMap[k] || k.toUpperCase();
      const val = typeof v === 'string' && valueMap[v] ? valueMap[v] : v;
      return `${label}: ${val}`;
    };

    const keys = Object.keys(payload).filter(k => k !== 'password' && k !== 'auth_token');
    
    if (keys.length === 1) {
      return formatEntry(keys[0], payload[keys[0]]);
    }

    return keys.slice(0, 2).map(k => formatEntry(k, payload[k])).join(' | ') + (keys.length > 2 ? ' ...' : '');
  };

  const getMethodBadge = (method: string) => {
    const colors: Record<string, string> = {
      'POST': 'text-blue-600 bg-blue-50 border-blue-200',
      'PATCH': 'text-amber-700 bg-amber-50 border-amber-200',
      'PUT': 'text-purple-700 bg-purple-50 border-purple-200',
      'DELETE': 'text-rose-700 bg-rose-50 border-rose-200'
    };
    return (
      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black font-sans tracking-widest border shadow-sm ${colors[method] || 'text-gray-500 bg-gray-50'}`}>
        {method}
      </span>
    );
  };

  const AuditDetailModal = ({ log, onClose }: { log: any; onClose: () => void }) => {
    if (!log) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-10 animate-in fade-in duration-300">
        <div className="absolute inset-0 bg-[#262626]/60 backdrop-blur-md" onClick={onClose} />
        <Card className="relative w-full max-w-4xl bg-white border-none shadow-[0_40px_120px_rgba(0,0,0,0.25)] flex flex-col max-h-[90vh] overflow-hidden rounded-none p-0">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[#F0F0F0] bg-slate-50/50">
             <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-[#262626] text-white rounded-full flex items-center justify-center">
                   <Shield size={20} />
                </div>
                <div>
                   <h2 className="text-sm font-black text-[#262626] uppercase tracking-widest">{getEventDescription(log)}</h2>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">SAMS Immutable Ledger • {log._id}</p>
                </div>
             </div>
             <button onClick={onClose} className="h-10 w-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">
                <X size={20} className="text-slate-400" />
             </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Section: Basic Info */}
                <div className="space-y-6">
                   <h3 className="text-[10px] font-black text-[#4680FF] uppercase tracking-[0.2em] border-b pb-2">{t('identifying_info' as any)}</h3>
                   <div className="space-y-4">
                      <div className="flex items-start space-x-4">
                         <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                            <UserIcon size={16} className="text-indigo-500" />
                         </div>
                         <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">{t('performed_by' as any)}</p>
                            <p className="text-sm font-black text-[#262626] uppercase tracking-tight">{log.actor_name}</p>
                            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">{renderRoleLabel(log.actor_role)}</p>
                         </div>
                      </div>
                      <div className="flex items-start space-x-4">
                         <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            <Globe size={16} className="text-slate-500" />
                         </div>
                         <div className="flex-1">
                            <p className="text-[9px] font-bold text-slate-400 uppercase">{t('ip_endpoint' as any)}</p>
                            <p className="text-[11px] font-mono font-bold text-[#262626]">{log.ip_address || '127.0.0.1'}</p>
                            <div className="flex items-center space-x-2 mt-1">
                               {getMethodBadge(log.method)}
                               <span className="text-[10px] font-mono text-slate-400">{log.endpoint}</span>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Section: Status & Time */}
                <div className="space-y-6">
                   <h3 className="text-[10px] font-black text-[#4680FF] uppercase tracking-[0.2em] border-b pb-2">{t('status_time' as any)}</h3>
                   <div className="space-y-4">
                      <div className="flex items-start space-x-4">
                         <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            <Clock size={16} className="text-slate-500" />
                         </div>
                         <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">{t('log_time' as any)}</p>
                            <p className="text-sm font-black text-[#262626] uppercase tracking-tight">{new Date(log.timestamp).toLocaleString('vi-VN')}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight italic">{t('processing_latency' as any)}: {log.response_time || '40ms'}</p>
                         </div>
                      </div>
                      <div className="flex items-start space-x-4">
                         <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
                            <Terminal size={16} className="text-green-500" />
                         </div>
                         <div>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">{t('http_result' as any)}</p>
                            <div className="mt-1 flex items-center space-x-2">
                               <span className="text-lg font-black text-[#262626]">{log.status_code}</span>
                               <span className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-widest ${log.status_code >= 400 ? 'text-red-500' : 'text-green-500'}`}>
                                  {getStatusLabel(log.status_code)}
                               </span>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Section: Payload / Detailed Data */}
             <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                   <h3 className="text-[10px] font-black text-[#4680FF] uppercase tracking-[0.2em]">{t('payload_data' as any)}</h3>
                   <div className="flex items-center space-x-2 bg-slate-50 px-3 py-1 rounded-full border border-slate-100 shadow-sm">
                      <Cpu size={12} className="text-slate-400" />
                      <span className="text-[9px] font-bold text-slate-500 uppercase italic">Raw Input Object</span>
                   </div>
                </div>
                <div className="bg-[#1E1E1E] rounded-none p-6 overflow-hidden relative shadow-inner">
                   <div className="absolute top-0 right-0 p-3 opacity-20 pointer-events-none">
                      <Terminal size={100} className="text-white" />
                   </div>
                   <pre className="text-[11px] font-mono text-indigo-100 overflow-x-auto custom-scrollbar leading-relaxed">
                      {JSON.stringify(log.payload, null, 2)}
                   </pre>
                </div>
             </div>
          </div>

          {/* Footer */}
          <div className="p-6 bg-slate-50/80 border-t border-[#F0F0F0] flex justify-end">
             <Button onClick={onClose} variant="primary" className="h-12 px-8 bg-[#262626] hover:bg-black text-white font-black uppercase text-[10px] tracking-widest rounded-none">
                {t('close_details' as any)}
             </Button>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-10">
      <PageHeader 
        title={t('audit_logs' as any) || "Phân tích Nhật ký Hoạt động"}
        description="Ghi lại vết dầu vân tay của mọi thay đổi nhân sự và cấu hình an ninh. Sổ cái bất biến, hoạt động liên tục 24/7/365 để bảo mật khu vực."
        portalName="QUẢN TRỊ"
      >
        <Button onClick={() => fetchLogs()} variant="ghost" className="h-12 border-[#F0F0F0] font-bold font-sans uppercase text-[10px] tracking-[0.3em] px-8 rounded-none shadow-sm group">
           <History size={18} className="mr-2 text-[#8C8C8C] group-hover:text-[#4680FF] transition-colors" />
           {t('refresh_data' as any)}
        </Button>
      </PageHeader>

      {/* Advanced Filter Bar */}
      <div className="space-y-4 bg-white p-6 rounded-none border border-[#F0F0F0] shadow-sm mx-2">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
           <div className="lg:col-span-2 relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
              <input 
                value={filters.actor}
                onChange={(e) => setFilters({...filters, actor: e.target.value})}
                onKeyDown={(e) => e.key === 'Enter' && fetchLogs()}
                type="text" 
                placeholder={t('search_actor_placeholder' as any)} 
                className="w-full h-12 pl-12 pr-6 bg-[#F8F9FA] border-none rounded-none text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]"
              />
           </div>
           <select 
             value={filters.role}
             onChange={(e) => setFilters({...filters, role: e.target.value})}
             className="h-12 px-6 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none"
           >
              <option value="">{t('all_security_roles' as any)}</option>
              <option value="SUPER_ADMIN">{t('super_admin_only' as any)}</option>
              <option value="HR">{t('hr_activity' as any)}</option>
              <option value="SECURITY">{t('security_activity' as any)}</option>
           </select>
           <div className="flex space-x-2">
              <input 
                type="date"
                value={filters.start}
                onChange={(e) => setFilters({...filters, start: e.target.value})}
                className="flex-1 h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase text-[#262626] outline-none"
              />
              <input 
                type="date"
                value={filters.end}
                onChange={(e) => setFilters({...filters, end: e.target.value})}
                className="flex-1 h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase text-[#262626] outline-none"
              />
           </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#F8F9FA]">
           <div className="flex items-center space-x-2">
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{t('http_method' as any)}:</span>
              <div className="flex gap-1">
                 {['POST', 'PATCH', 'DELETE'].map(m => (
                    <button 
                      key={m}
                      onClick={() => setFilters({...filters, method: filters.method === m ? '' : m})}
                      className={`px-3 py-1.5 rounded-none text-[9px] font-bold font-sans uppercase tracking-tight transition-all ${filters.method === m ? 'bg-[#262626] text-white' : 'bg-[#F8F9FA] text-[#8C8C8C] hover:bg-[#F0F0F0]'}`}
                    >
                       {m}
                    </button>
                 ))}
              </div>
           </div>

           <div className="flex items-center space-x-2 ml-auto">
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{t('result_level' as any)}:</span>
              <select 
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
              >
                 <option value="">{t('all_results' as any)}</option>
                 <option value="SUCCESS">{t('success_2xx' as any)}</option>
                 <option value="ERROR">{t('error_4xx' as any)}</option>
              </select>
           </div>

           <button 
              onClick={() => setFilters({ actor: '', role: '', start: '', end: '', method: '', status: '' })}
              className="text-[9px] font-bold font-sans text-red-400 hover:text-red-500 uppercase tracking-widest ml-4"
           >
              Xóa bộ lọc
           </button>
        </div>
      </div>

      <div className="space-y-6">

        <Card className="p-0 overflow-hidden border-none shadow-2xl shadow-gray-200/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">{t('activity_event' as any)}</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] w-fit whitespace-nowrap">{t('actor' as any)}</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">{t('target_resource' as any)}</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] w-fit whitespace-nowrap">{t('time' as any)}</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] text-right w-fit whitespace-nowrap">{t('result' as any)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0F0] bg-white">
                {loading ? (
                   Array.from({ length: 6 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={5} />
                   ))
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center">
                       <div className="flex flex-col items-center space-y-4 opacity-30">
                          <FileSearch size={48} />
                          <p className="text-[10px] font-bold font-sans uppercase tracking-[0.4em]">{t('no_events_recorded' as any)}</p>
                       </div>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr 
                      key={log._id} 
                      onClick={() => setSelectedLog(log)}
                      className="group hover:bg-[#F8F9FA] transition-all cursor-pointer"
                    >
                      <td className="px-4 py-4 min-w-[280px]">
                        <div className="flex items-center space-x-4">
                          <div className={`h-11 w-11 rounded-full overflow-hidden flex items-center justify-center shrink-0 ${log.status_code >= 400 ? 'bg-red-50 text-red-500' : 'bg-[#262626] text-white shadow-lg shadow-[#262626]/20'}`}>
                            {log.actor_avatar ? (
                              <img 
                                src={log.actor_avatar.startsWith('http') ? log.actor_avatar : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${log.actor_avatar}`} 
                                alt="Actor" 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Shield size={20} />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0">
                             <span className="text-[11px] font-black font-sans text-[#262626] uppercase tracking-tight group-hover:text-[#4680FF] transition-colors truncate">
                                {getEventDescription(log)}
                             </span>
                             <div className="flex items-center space-x-2 mt-1.5">
                                {getMethodBadge(log.method)}
                                <span className="text-[8px] font-bold text-[#BFBFBF] uppercase tracking-widest truncate max-w-[150px]">{log.endpoint}</span>
                             </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 w-fit whitespace-nowrap">
                         <div className="flex flex-col">
                            <span className="text-[11px] font-black font-sans text-[#262626] uppercase tracking-tight">{log.actor_name}</span>
                            <span className="text-[9px] font-bold text-[#4680FF] uppercase tracking-[0.15em] mt-1">{renderRoleLabel(log.actor_role)}</span>
                         </div>
                      </td>
                      <td className="px-4 py-4 max-w-[250px] min-w-0">
                        <div className="overflow-hidden text-ellipsis whitespace-nowrap bg-[#F8F9FA] px-3 py-1.5 border border-[#F0F0F0] rounded-none layer-shadow">
                           <span className="text-[9px] font-mono font-bold text-[#8C8C8C] uppercase">
                             {formatPayload(log.payload)}
                           </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 w-fit whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                           <Clock size={12} className="text-[#BFBFBF] shrink-0" />
                           <span className="text-[10px] font-mono font-bold text-[#8C8C8C] uppercase tracking-tighter">
                              {new Date(log.timestamp).toLocaleString('vi-VN')}
                           </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right w-fit whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1.5 rounded-none text-[8px] font-black font-sans uppercase tracking-widest shadow-sm ${log.status_code >= 400 ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                           {getStatusLabel(log.status_code)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between px-2 pt-4">
           <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                 {t('viewing_records' as any).replace('{{count}}', logs.length.toString()).replace('{{total}}', totalLogs.toString())}
              </span>
           </div>

           <div className="flex items-center space-x-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="h-10 w-10 flex items-center justify-center bg-white border border-[#F0F0F0] text-gray-400 hover:text-[#4680FF] disabled:opacity-30 disabled:hover:text-gray-400 transition-all"
              >
                 <ChevronRight size={18} className="rotate-180" />
              </button>
              
              <div className="flex items-center">
                 {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      onClick={() => setCurrentPage(p)}
                      className={`h-10 w-10 text-[10px] font-black transition-all border-y border-r border-[#F0F0F0] ${p === 1 ? 'border-l' : ''} ${currentPage === p ? 'bg-[#262626] text-white border-[#262626]' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
                    >
                       {p}
                    </button>
                 ))}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="h-10 w-10 flex items-center justify-center bg-white border border-[#F0F0F0] text-gray-400 hover:text-[#4680FF] disabled:opacity-30 disabled:hover:text-gray-400 transition-all"
              >
                 <ChevronRight size={18} />
              </button>
           </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <AuditDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}
