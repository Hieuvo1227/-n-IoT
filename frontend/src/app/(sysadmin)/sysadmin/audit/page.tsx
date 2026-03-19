'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Search, Filter, History, ChevronRight, FileSearch, Trash2, Download, WifiOff, Clock } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function AuditLogsPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    actor: '',
    role: '',
    start: '',
    end: '',
    method: '',
    status: '',
  });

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

       const res = await apiClient.get(`/audit/logs?${params.toString()}`);
       setLogs(res.data);
     } catch (e) {
       console.error('Failed to fetch audit ledger', e);
     } finally {
       setLoading(false);
     }
  };

  useEffect(() => {
    fetchLogs();
  }, [filters.role, filters.method, filters.status]); // Auto-fetch on change

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const getMethodBadge = (method: string) => {
    const colors: Record<string, string> = {
      'POST': 'text-blue-500 bg-blue-50 border-blue-100',
      'PATCH': 'text-amber-600 bg-amber-50 border-amber-100',
      'PUT': 'text-purple-600 bg-purple-50 border-purple-100',
      'DELETE': 'text-red-600 bg-red-50 border-red-100'
    };
    return (
      <span className={`px-2 py-1 rounded text-[8px] font-bold font-sans tracking-tight border ${colors[method] || 'text-gray-500 bg-gray-50'}`}>
        {method}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-10">
      <PageHeader 
        title={t('audit_logs' as any) || "Security Audit Trail"}
        description="Immutable ledger for all administrative actions and security interventions. Tracking identity-link operations 24/7/365."
        portalName="SYSADMIN"
      >
        <Button onClick={() => fetchLogs()} variant="ghost" className="h-12 border-[#F0F0F0] font-bold font-sans uppercase text-[10px] tracking-[0.3em] px-8 rounded-none shadow-sm group">
           <History size={18} className="mr-2 text-[#8C8C8C] group-hover:text-[#4680FF] transition-colors" />
           Refresh Feed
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
                placeholder="Search actor identity..." 
                className="w-full h-12 pl-12 pr-6 bg-[#F8F9FA] border-none rounded-none text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]"
              />
           </div>
           <select 
             value={filters.role}
             onChange={(e) => setFilters({...filters, role: e.target.value})}
             className="h-12 px-6 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none"
           >
              <option value="">All Security Roles</option>
              <option value="SUPER_ADMIN">Super Admin Only</option>
              <option value="HR">HR Operations</option>
              <option value="SECURITY">Field Security</option>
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
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">HTTP Method:</span>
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
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Result Level:</span>
              <select 
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
              >
                 <option value="">All Results</option>
                 <option value="SUCCESS">Success (2xx)</option>
                 <option value="ERROR">Errors (4xx+)</option>
              </select>
           </div>

           <button 
              onClick={() => setFilters({ actor: '', role: '', start: '', end: '', method: '', status: '' })}
              className="text-[9px] font-bold font-sans text-red-400 hover:text-red-500 uppercase tracking-widest ml-4"
           >
              Clear Filters
           </button>
        </div>
      </div>

      <div className="space-y-6">

        <Card className="p-0 overflow-hidden border-none shadow-2xl shadow-gray-200/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                  <th className="px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Operation Event</th>
                  <th className="px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Actor Identity</th>
                  <th className="px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Target Resource</th>
                  <th className="px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Timestamp</th>
                  <th className="px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0F0] bg-white">
                {loading ? (
                   Array(5).fill(0).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                         <td colSpan={5} className="px-8 py-8"><div className="h-4 bg-gray-50 rounded" /></td>
                      </tr>
                   ))
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-8 py-20 text-center">
                       <div className="flex flex-col items-center space-y-4 opacity-30">
                          <FileSearch size={48} />
                          <p className="text-[10px] font-bold font-sans uppercase tracking-[0.4em]">No matching events recorded</p>
                       </div>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="group hover:bg-[#F8F9FA] transition-all cursor-pointer">
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-4">
                          <div className={`h-10 w-10 rounded-none flex items-center justify-center ${log.status_code >= 400 ? 'bg-red-50 text-red-500' : 'bg-[#262626] text-white'}`}>
                            <Shield size={20} />
                          </div>
                          <div className="flex flex-col">
                             <div className="flex items-center space-x-2">
                                {getMethodBadge(log.method)}
                                <span className="text-xs font-bold font-sans text-[#262626] uppercase italic underline decoration-transparent group-hover:decoration-current transition-all decoration-2 underline-offset-4 tracking-tight">
                                   {log.endpoint?.split('/')[2] || 'SYSTEM'}
                                </span>
                             </div>
                             <span className="text-[9px] font-bold text-[#8C8C8C] mt-1 tracking-tight">{log.endpoint}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                         <div className="flex flex-col">
                            <span className="text-xs font-bold font-sans text-[#262626] uppercase">{log.actor_name}</span>
                            <span className="text-[9px] font-bold text-[#4680FF] uppercase tracking-widest">{log.actor_role}</span>
                         </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap">
                           <span className="text-[10px] font-mono font-bold text-[#8C8C8C] uppercase">{JSON.stringify(log.payload)}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center space-x-2">
                           <Clock size={14} className="text-[#BFBFBF]" />
                           <span className="text-xs font-mono font-bold text-[#8C8C8C] uppercase whitespace-nowrap">
                              {new Date(log.timestamp).toLocaleString('vi-VN')}
                           </span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <span className={`px-4 py-2 rounded-none text-[10px] font-bold font-sans uppercase tracking-widest border ${log.status_code < 400 ? 'bg-emerald-50 text-emerald-600 border-emerald-100/50' : 'bg-red-50 text-red-600 border-red-100/50'}`}>
                          HTTP {log.status_code}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
