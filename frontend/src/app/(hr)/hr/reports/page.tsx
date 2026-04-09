'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { FileDown, Calendar, Filter, FileText, CheckCircle2, Search, Download, Printer, RefreshCw, BarChart2, ShieldCheck, Users, ChevronRight } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { Skeleton } from '@/components/shared/Skeleton';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { Pagination } from '@/components/shared/Pagination';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRReportsPage() {
  const { t } = useTranslation();
  
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  const [exporting, setExporting] = useState(false);

  // Poll HR reports every 10 seconds
  const { data: usersReport, error, isLoading: loading, mutate } = useSWR(
    `/reports/summary?month=${selectedMonth}&department=${selectedDepartment}`, 
    fetcher, { refreshInterval: 10000 }
  );

  const { data: departmentsRes } = useSWR('/users/departments', fetcher);
  const departments = departmentsRes || [];

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await apiClient.get(`/reports/export?month=${selectedMonth}&department=${selectedDepartment}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      let filename = `bao-cao-nhan-su-${selectedMonth}`;
      if (selectedDepartment !== 'ALL') filename += `-${selectedDepartment}`;
      link.download = filename + '.csv';
      link.click();
      URL.revokeObjectURL(url);
      mutate();
    } catch (e) {
      console.error('Export failed', e);
    } finally {
      setExporting(false);
    }
  };

  const filteredData = React.useMemo(() => {
    if (!usersReport) return [];
    if (!searchTerm) return usersReport;
    return usersReport.filter((u: any) => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      u.code?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [usersReport, searchTerm]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const currentData = React.useMemo(() => {
    return filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  // Compute aggregated stats
  const totalUsers = usersReport?.length || 0;
  const totalGranted = (usersReport || []).reduce((acc: number, u: any) => acc + (u.granted || 0), 0);
  const totalDenied = (usersReport || []).reduce((acc: number, u: any) => acc + (u.denied || 0), 0);
  const totalTraffic = totalGranted + totalDenied;
  const accessRate = totalTraffic > 0 ? Math.round((totalGranted / totalTraffic) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <PageHeader 
        title={t('reports') || "Analytics Center"}
        description={t('hr_reports_desc')}
        portalName={t('hr_portal_name')}
      >
        <div className="flex space-x-3">
          <button 
            onClick={handleExportCsv}
            disabled={exporting || loading}
            className="h-12 px-8 bg-[#262626] hover:bg-black text-white font-bold font-sans uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-black/10 transition-all flex items-center rounded-xl disabled:opacity-60"
          >
            {exporting
              ? <><RefreshCw size={14} className="mr-3 animate-spin" />{t('syncing')}</>
              : <><FileDown size={18} className="mr-3" />{t('export_csv_btn')}</>
            }
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Statistics Grid - Top Row on Large Screens */}
        <div className="xl:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
           <StatCard 
             label={t('app_scale_label')} 
             value={totalUsers} 
             icon={<Users size={24} />} 
             color="from-[#4680FF] to-[#004AEB]" 
           />
           <StatCard 
             label={t('valid_count_label')} 
             value={totalGranted} 
             icon={<CheckCircle2 size={24} />} 
             color="from-emerald-500 to-teal-600" 
           />
           <StatCard 
             label={t('failure_denied_label')} 
             value={totalDenied} 
             icon={<ShieldCheck size={24} />} 
             risk={totalDenied > 10}
             color="from-rose-500 to-red-700" 
           />
           <StatCard 
             label={t('success_index_label')} 
             value={`${accessRate}%`} 
             icon={<BarChart2 size={24} />} 
             color="from-amber-400 to-orange-600" 
           />
        </div>

        {/* Filters Sidebar */}
        <div className="xl:col-span-3 space-y-6">
          <Card className="p-8 border-none shadow-2xl shadow-gray-200/50 bg-white rounded-3xl space-y-8">
            <div className="space-y-2">
              <h3 className="text-sm font-black text-[#262626] uppercase tracking-widest">{t('report_config')}</h3>
              <div className="h-1 w-12 bg-[#4680FF] rounded-full" />
            </div>

            <div className="space-y-6 pt-4">
              <FormField label={t('select_month_label')}>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
                  <Input 
                    type="month" 
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="pl-12 bg-[#F8F9FA] border-transparent hover:bg-white hover:border-[#F0F0F0]"
                  />
                </div>
              </FormField>

              <FormField label={t('dept_label')}>
                <div className="relative">
                  <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
                  <Select 
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="pl-12 bg-[#F8F9FA] border-transparent hover:bg-white hover:border-[#F0F0F0]"
                  >
                    <option value="ALL">{t('all_depts_val')}</option>
                    {departments.map((d: any) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </Select>
                </div>
              </FormField>
            </div>
          </Card>

          <Card className="p-8 bg-[#262626] border-none shadow-2xl shadow-black/10 rounded-3xl group overflow-hidden relative">
             <div className="absolute -right-8 -bottom-8 bg-white/5 w-32 h-32 rounded-full transition-all group-hover:scale-150" />
             <div className="relative z-10 space-y-4">
                <div className="w-10 h-10 bg-[#4680FF] rounded-xl flex items-center justify-center text-white shadow-lg shadow-[#4680FF]/40">
                   <Download size={18} />
                </div>
                <h4 className="font-bold text-white text-lg tracking-tight">{t('export_raw_data')}</h4>
                <p className="text-[10px] font-medium text-white/50 leading-relaxed uppercase tracking-wider">
                  {t('export_raw_desc').replace('{{dept}}', selectedDepartment !== 'ALL' ? selectedDepartment : 'TOÀN CƠ QUAN')}
                </p>
                <button 
                  onClick={handleExportCsv}
                  className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all"
                >
                  {t('download_report')}
                </button>
             </div>
          </Card>
        </div>

        {/* Data List Container */}
        <div className="xl:col-span-9 space-y-6">
           <Card className="p-0 border-none shadow-2xl shadow-gray-200/50 rounded-3xl overflow-hidden bg-white flex flex-col min-h-[600px]">
              <div className="px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#F0F0F0]">
                 <div className="space-y-1">
                    <h3 className="font-black text-[#262626] uppercase tracking-[0.1em] text-sm italic">{t('personnel_records_title').replace('{{month}}', selectedMonth)}</h3>
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{filteredData.length} BẢN GHI TÌM THẤY</p>
                 </div>
                 
                 <div className="relative w-full md:w-80">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
                    <Input 
                      placeholder="Tìm theo tên hoặc mã nhân viên..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 bg-[#F8F9FA] rounded-xl border-transparent focus:bg-white focus:border-[#4680FF]/20"
                    />
                 </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#F8F9FA]/50 border-b border-[#F0F0F0]">
                    <tr>
                      <th className="px-8 py-5 text-[10px] font-black text-[#8C8C8C] uppercase tracking-widest">{t('emp_code_name_header')}</th>
                      <th className="px-8 py-5 text-[10px] font-black text-[#8C8C8C] uppercase tracking-widest">{t('dept_role_header')}</th>
                      <th className="px-8 py-5 text-[10px] font-black text-emerald-500 uppercase tracking-widest text-center">{t('entry_count_header')}</th>
                      <th className="px-8 py-5 text-[10px] font-black text-rose-500 uppercase tracking-widest text-center">{t('anomaly_header')}</th>
                      <th className="px-8 py-5 text-[10px] font-black text-[#262626] uppercase tracking-widest text-right">{t('total_density_header')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]/50">
                    {loading ? (
                       Array(8).fill(0).map((_, i) => (
                         <tr key={i}><td colSpan={5} className="px-8 py-4"><Skeleton className="h-8 w-full rounded-lg" /></td></tr>
                       ))
                    ) : filteredData.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-32 text-center">
                           <div className="flex flex-col items-center justify-center space-y-4">
                              <div className="w-16 h-16 bg-[#F8F9FA] rounded-3xl flex items-center justify-center text-[#D9D9D9]">
                                 <Search size={32} />
                              </div>
                              <p className="text-xs font-bold text-[#BFBFBF] uppercase tracking-widest">{t('no_data_this_month')}</p>
                           </div>
                        </td>
                      </tr>
                    ) : currentData.map((u: any, i: number) => (
                      <tr key={u.id} className="group hover:bg-[#F8F9FA] transition-all cursor-pointer">
                        <td className="px-8 py-5">
                           <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center font-black text-[#8C8C8C] text-xs">
                                 {u.name.charAt(0)}
                              </div>
                              <div>
                                 <p className="text-sm font-bold text-[#262626] group-hover:text-[#4680FF] transition-colors">{u.name}</p>
                                 <p className="text-[10px] font-bold font-mono text-[#8C8C8C] uppercase mt-0.5">#{u.code || 'ID-ERR'}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-8 py-5">
                           <span className="px-3 py-1 bg-blue-50 text-[#4680FF] text-[9px] font-black uppercase tracking-widest rounded-full">{u.department}</span>
                           <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight mt-1 ml-1">{u.role?.name || 'MEMBER'}</p>
                        </td>
                        <td className="px-8 py-5 text-center">
                           <span className="text-lg font-black text-[#262626]">{u.granted}</span>
                        </td>
                        <td className="px-8 py-5 text-center">
                           <span className={`px-3 py-1 rounded-lg text-[10px] font-black ${u.denied > 5 ? 'bg-red-100 text-red-600 animate-pulse' : u.denied > 0 ? 'bg-orange-100 text-orange-600' : 'bg-gray-50 text-gray-300'}`}>
                               {u.denied > 0 ? `+${u.denied} ALERTS` : 'CLEAN'}
                           </span>
                        </td>
                         <td className="px-8 py-5 text-right flex items-center justify-end space-x-4">
                           <div className="hidden md:flex flex-col items-end space-y-1">
                              <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                 <div 
                                    className="h-full bg-[#4680FF] rounded-full transition-all duration-1000" 
                                    style={{ width: `${Math.min((u.total / (totalTraffic || 1)) * 100 * 5, 100)}%` }}
                                 />
                              </div>
                              <span className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-tighter">Density Index</span>
                           </div>
                           <div className="flex items-center space-x-2">
                             <span className="text-lg font-black text-[#4680FF] tracking-tight">{u.total}</span>
                             <ChevronRight size={14} className="text-[#D9D9D9] group-hover:text-[#4680FF] group-hover:translate-x-1 transition-all" />
                           </div>
                         </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!loading && totalPages > 1 && (
                <div className="px-8 py-6 bg-[#F8F9FA]/30 border-t border-[#F0F0F0]">
                  <Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    totalItems={filteredData.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                  />
                </div>
              )}
           </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color, trend, risk }: any) {
   return (
      <Card className="relative overflow-hidden border-none shadow-2xl shadow-gray-200/50 p-6 group rounded-3xl bg-white">
         <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${color} opacity-5 -mr-8 -mt-8 rounded-full transition-all group-hover:scale-110`} />
         <div className="relative z-10 flex items-start justify-between">
            <div className={`p-3 rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg`}>
               {icon}
            </div>
            {trend && (
               <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2 py-1 rounded-full">{trend}</span>
            )}
            {risk && (
               <span className="text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-1 rounded-full animate-pulse tracking-widest">RISK</span>
            )}
         </div>
         <div className="mt-6 space-y-1">
            <p className="text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.1em]">{label}</p>
            <p className="text-3xl font-black text-[#262626] tracking-tight">{value}</p>
         </div>
      </Card>
   );
}
