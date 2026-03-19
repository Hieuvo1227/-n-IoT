'use client';

import React, { useState, useEffect } from 'react';
import { FileDown, Calendar, Filter, FileText, CheckCircle2, Search, Download, Printer, RefreshCw, BarChart2, ShieldCheck, Users } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

export default function HRReportsPage() {
  const { t } = useTranslation();
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/reports/summary?month=${selectedMonth}`);
      setSummary(res.data);
    } catch (e) {
      console.error('Failed to fetch report summary', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSummary(); }, [selectedMonth]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await apiClient.get(`/reports/export?month=${selectedMonth}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `bao-cao-${selectedMonth}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed', e);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title={t('reports' as any) || "Analytics Center"}
        description="Tổng hợp dữ liệu truy cập và báo cáo hiệu suất cho tất cả các cổng nhân sự."
        portalName="HR"
      >
        <div className="flex space-x-3">
          <button 
            onClick={handleExportCsv}
            disabled={exporting}
            className="h-12 px-8 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest shadow-lg shadow-[#4680FF]/15 transition-all flex items-center border-b-4 border-[#004AEB] disabled:opacity-60"
          >
            {exporting
              ? <><RefreshCw size={14} className="mr-2 animate-spin" />Đang xuất...</>
              : <><FileDown size={16} className="mr-2" />Xuất CSV</>
            }
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Sidebar Filter */}
        <div className="xl:col-span-1 space-y-6">
          <Card className="p-8 border-none shadow-2xl shadow-gray-100 bg-white space-y-8 rounded-none">
            <h3 className="font-bold font-sans italic uppercase text-xs tracking-widest text-indigo-600 border-b pb-4 border-indigo-50">Bộ lọc báo cáo</h3>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest px-1">Chọn tháng</label>
                <input 
                  type="month" 
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full p-4 bg-gray-50 border-none rounded-none text-sm font-bold text-gray-700 focus:ring-2 focus:ring-indigo-500/20" 
                />
              </div>
              <Button onClick={fetchSummary} disabled={loading} className="w-full h-14 bg-gray-900 font-bold font-sans uppercase tracking-[0.2em] text-[10px] rounded-none">
                {loading ? <><RefreshCw size={12} className="mr-2 animate-spin" />Đang tải...</> : 'Xem báo cáo'}
              </Button>
            </div>
          </Card>

          <Card className="p-8 border-none shadow-xl shadow-gray-100 bg-indigo-50 rounded-none space-y-4">
            <div className="p-3 bg-white rounded-none w-fit text-indigo-600 flex shadow-sm"><FileDown size={20} /></div>
            <h4 className="font-bold font-sans text-indigo-900 tracking-tight text-lg leading-tight">Xuất báo cáo</h4>
            <p className="text-xs font-semibold text-indigo-700/70 leading-relaxed">Nhấn "Xuất CSV" để tải toàn bộ dữ liệu truy cập tháng này. File có hỗ trợ tiếng Việt (UTF-8 BOM).</p>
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
          ) : summary ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Tổng nhân sự', value: summary.totalUsers?.toLocaleString('vi-VN') || '—', icon: <Users size={20} />, color: 'text-[#4680FF] bg-blue-50' },
                { label: 'Lần vào GRANTED', value: summary.totalGranted?.toLocaleString('vi-VN') || '—', icon: <CheckCircle2 size={20} />, color: 'text-emerald-600 bg-emerald-50' },
                { label: 'Lần từ chối DENIED', value: summary.totalDenied?.toLocaleString('vi-VN') || '—', icon: <ShieldCheck size={20} />, color: 'text-red-500 bg-red-50' },
                { label: 'Tỷ lệ thành công', value: `${summary.accessRate || 0}%`, icon: <BarChart2 size={20} />, color: 'text-amber-500 bg-amber-50' },
              ].map((stat, i) => (
                <Card key={i} className="p-6 border-none shadow-lg shadow-gray-100 bg-white rounded-none">
                  <div className={`w-10 h-10 rounded-none flex items-center justify-center mb-4 ${stat.color}`}>
                    {stat.icon}
                  </div>
                  <p className="text-[10px] font-bold font-sans text-gray-400 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-3xl font-bold font-sans text-gray-900 mt-1 tracking-tight">{stat.value}</p>
                </Card>
              ))}
            </div>
          ) : null}

          {/* Daily Trend Table */}
          {summary?.dailyTrend?.length > 0 && (
            <Card className="p-0 border-none shadow-xl shadow-gray-100 rounded-none overflow-hidden">
              <div className="px-8 py-5 bg-white border-b border-[#F0F0F0] flex items-center justify-between">
                <h3 className="font-bold font-sans text-[#262626] uppercase tracking-widest text-sm">Xu hướng theo ngày — Tháng {selectedMonth}</h3>
                <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{summary.dailyTrend.length} ngày có dữ liệu</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#F8F9FA]">
                    <tr>
                      <th className="px-8 py-4 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Ngày</th>
                      <th className="px-8 py-4 text-[10px] font-bold font-sans text-emerald-500 uppercase tracking-widest">GRANTED</th>
                      <th className="px-8 py-4 text-[10px] font-bold font-sans text-red-400 uppercase tracking-widest">DENIED</th>
                      <th className="px-8 py-4 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Tổng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F9FA]">
                    {summary.dailyTrend.map((d: any, i: number) => (
                      <tr key={i} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="px-8 py-4 text-sm font-bold text-[#262626]">Ngày {d.day}</td>
                        <td className="px-8 py-4 text-sm font-bold text-emerald-600">{d.granted.toLocaleString('vi-VN')}</td>
                        <td className="px-8 py-4 text-sm font-bold text-red-500">{d.denied.toLocaleString('vi-VN')}</td>
                        <td className="px-8 py-4 text-sm font-bold text-[#8C8C8C]">{(d.granted + d.denied).toLocaleString('vi-VN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Export Banner */}
          <div className="bg-gray-900 rounded-none p-10 flex flex-col md:flex-row items-center justify-between space-y-6 md:space-y-0 relative overflow-hidden">
            <div className="relative z-10 space-y-2">
              <h3 className="text-2xl font-bold font-sans text-white italic tracking-tight uppercase">Xuất dữ liệu thô</h3>
              <p className="text-gray-400 font-medium text-sm">Tải toàn bộ log truy cập tháng {selectedMonth} dưới dạng CSV tương thích Excel.</p>
            </div>
            <Button 
              onClick={handleExportCsv}
              disabled={exporting}
              className="relative z-10 h-14 px-10 bg-white text-gray-900 font-bold font-sans uppercase tracking-[0.2em] text-[10px] rounded-none shadow-2xl hover:bg-indigo-50 transition-all active:scale-95 disabled:opacity-60"
            >
              {exporting ? <><RefreshCw size={14} className="mr-2 animate-spin" />Đang xuất...</> : <><FileDown size={16} className="mr-2" />Xuất CSV</>}
            </Button>
            <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-indigo-500/10 to-transparent"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
