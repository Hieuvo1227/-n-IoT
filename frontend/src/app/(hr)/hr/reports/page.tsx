'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { FileDown, Calendar, Filter, FileText, CheckCircle2, Search, Download, Printer, RefreshCw, BarChart2, ShieldCheck, Users } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRReportsPage() {
  const { t } = useTranslation();
  
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [exporting, setExporting] = useState(false);

  // Poll HR reports every 10 seconds
  const { data: usersReport, error, isLoading: loading } = useSWR(
    `/reports/summary?month=${selectedMonth}&department=${selectedDepartment}`, 
    fetcher, { refreshInterval: 10000 }
  );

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
    } catch (e) {
      console.error('Export failed', e);
    } finally {
      setExporting(false);
    }
  };

  // Compute aggregated stats for the cards
  const totalUsers = usersReport?.length || 0;
  const totalGranted = (usersReport || []).reduce((acc: number, u: any) => acc + (u.granted || 0), 0);
  const totalDenied = (usersReport || []).reduce((acc: number, u: any) => acc + (u.denied || 0), 0);
  const totalTraffic = totalGranted + totalDenied;
  const accessRate = totalTraffic > 0 ? Math.round((totalGranted / totalTraffic) * 100) : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title={t('reports' as any) || "Analytics Center"}
        description={t('hr_reports_desc' as any)}
        portalName="HR"
      >
        <div className="flex space-x-3">
          <button 
            onClick={handleExportCsv}
            disabled={exporting || loading}
            className="h-12 px-8 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest shadow-lg shadow-[#4680FF]/15 transition-all flex items-center border-b-4 border-[#004AEB] disabled:opacity-60"
          >
            {exporting
              ? <><RefreshCw size={14} className="mr-2 animate-spin" />{t('exporting_label' as any)}</>
              : <><FileDown size={16} className="mr-2" />{t('export_csv_btn' as any)}</>
            }
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Sidebar Filter */}
        <div className="xl:col-span-1 space-y-6">
          <Card className="p-8 border-none shadow-2xl shadow-gray-100 bg-white space-y-8 rounded-none">
            <h3 className="font-bold font-sans italic uppercase text-xs tracking-widest text-indigo-600 border-b pb-4 border-indigo-50">{t('report_config' as any)}</h3>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest px-1">{t('select_month_label' as any)}</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="month" 
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-none text-sm font-bold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-sans" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest px-1">{t('dept_label' as any)}</label>
                <div className="relative">
                  <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <select 
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-none text-xs font-bold font-sans text-gray-700 uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500/20 appearance-none"
                  >
                    <option value="ALL">{t('all_depts_val' as any)}</option>
                    <option value="IT">IT (Kỹ thuật)</option>
                    <option value="HR">HR (Nhân sự)</option>
                    <option value="FINANCE">FINANCE (Tài chính)</option>
                    <option value="OPERATIONS">OPERATIONS (Vận hành)</option>
                  </select>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-8 border-none shadow-xl shadow-gray-100 bg-indigo-50 rounded-none space-y-4">
            <div className="p-3 bg-white rounded-none w-fit text-indigo-600 flex shadow-sm"><FileDown size={20} /></div>
            <h4 className="font-bold font-sans text-indigo-900 tracking-tight text-lg leading-tight">{t('export_raw_data' as any)}</h4>
            <p className="text-xs font-semibold text-indigo-700/70 leading-relaxed">{t('export_raw_desc' as any).replace('{{dept}}', selectedDepartment !== 'ALL' ? selectedDepartment : t('all_school' as any))}</p>
          </Card>
        </div>

        {/* Main Content */}
        <div className="xl:col-span-3 space-y-6">
          {/* Summary Stats */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array(4).fill(0).map((_, i) => (
                <Card key={i} className="h-32 animate-pulse bg-gray-50 border-none"><></></Card>
              ))}
            </div>
          ) : error ? (
            <div className="p-8 bg-red-50 text-red-600 text-center text-sm font-bold uppercase tracking-widest">{t('load_data_error' as any)}</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: t('app_scale_label' as any), value: totalUsers.toLocaleString('vi-VN'), icon: <Users size={20} />, color: 'text-[#4680FF] bg-blue-50' },
                { label: t('valid_count_label' as any), value: totalGranted.toLocaleString('vi-VN'), icon: <CheckCircle2 size={20} />, color: 'text-emerald-600 bg-emerald-50' },
                { label: t('failure_denied_label' as any), value: totalDenied.toLocaleString('vi-VN'), icon: <ShieldCheck size={20} />, color: 'text-red-500 bg-red-50' },
                { label: t('success_index_label' as any), value: `${accessRate}%`, icon: <BarChart2 size={20} />, color: 'text-amber-500 bg-amber-50' },
              ].map((stat, i) => (
                <Card key={i} className="p-6 border-none shadow-lg shadow-gray-100 bg-white rounded-none uppercase transition-all hover:-translate-y-1">
                  <div className={`w-10 h-10 rounded-none flex items-center justify-center mb-4 ${stat.color}`}>
                    {stat.icon}
                  </div>
                  <p className="text-[10px] font-bold font-sans text-gray-400 tracking-widest">{stat.label}</p>
                  <p className="text-2xl lg:text-3xl font-bold font-sans text-gray-900 mt-2 tracking-tight normal-case">{stat.value}</p>
                </Card>
              ))}
            </div>
          )}

          {/* User Data Table */}
          {usersReport && (
            <Card className="p-0 border-none shadow-xl shadow-gray-100 rounded-none overflow-hidden flex flex-col min-h-[500px]">
              <div className="px-8 py-5 bg-white border-b border-[#F0F0F0] flex items-center justify-between">
                <h3 className="font-bold font-sans text-[#262626] uppercase tracking-[0.2em] text-sm italic">{t('personnel_records_title' as any).replace('{{month}}', selectedMonth)}</h3>
                <span className="text-[10px] font-bold text-[#4680FF] uppercase tracking-widest bg-blue-50 px-3 py-1">{usersReport.length} records</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#F8F9FA]">
                    <tr>
                      <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.2em]">{t('emp_code_name_header' as any)}</th>
                      <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.2em]">{t('dept_role_header' as any)}</th>
                      <th className="px-8 py-5 text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-[0.2em] text-center">{t('entry_count_header' as any)}</th>
                      <th className="px-8 py-5 text-[10px] font-bold font-sans text-red-400 uppercase tracking-[0.2em] text-center">{t('anomaly_header' as any)}</th>
                      <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.2em] text-right">{t('total_density_header' as any)}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F0]">
                    {usersReport.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-20 text-center">
                           <div className="flex flex-col items-center justify-center text-gray-400 space-y-4">
                              <Search size={32} />
                              <p className="text-[11px] font-bold font-sans uppercase tracking-widest leading-none">{t('no_data_this_month' as any)}</p>
                           </div>
                        </td>
                      </tr>
                    ) : usersReport.map((u: any, i: number) => (
                      <tr key={u.id} className="group hover:bg-[#F8F9FA]/60 transition-colors cursor-pointer">
                        <td className="px-8 py-4">
                           <p className="text-xs font-bold text-gray-900">{u.name}</p>
                           <p className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest mt-1">ID: {u.code}</p>
                        </td>
                        <td className="px-8 py-4">
                           <p className="text-[11px] font-bold font-sans text-gray-700 uppercase tracking-widest">{u.department}</p>
                           <p className="text-[10px] font-bold font-sans text-indigo-500 uppercase tracking-widest mt-1">{u.role?.name || 'GUEST'}</p>
                        </td>
                        <td className="px-8 py-4 text-center">
                           <span className="inline-flex items-center justify-center min-w-8 h-8 rounded bg-emerald-50 text-emerald-600 text-xs font-bold font-sans">{u.granted}</span>
                        </td>
                        <td className="px-8 py-4 text-center">
                           <span className={`inline-flex items-center justify-center min-w-8 h-8 rounded text-xs font-bold font-sans ${u.denied > 0 ? 'bg-red-50 text-red-500 animate-pulse' : 'text-gray-300'}`}>{u.denied}</span>
                        </td>
                        <td className="px-8 py-4 text-right">
                           <span className="text-sm font-bold font-sans text-[#262626] italic">{u.total}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
