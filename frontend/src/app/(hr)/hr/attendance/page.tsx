"use client";

import React, { useState } from 'react';
import useSWR from 'swr';
import { 
  Clock, 
  Calendar, 
  User, 
  FileText, 
  Filter, 
  Download, 
  ArrowRight, 
  CheckCircle2, 
  Timer, 
  Search,
  Loader2,
  Table as TableIcon
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { Input } from '@/components/shared/FormPrimitives';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { Pagination } from '@/components/shared/Pagination';
import { format } from 'date-fns';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRAttendancePage() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;
  
  const { data: attendance, error, isLoading } = useSWR('/access-logs/attendance', fetcher);

  const filteredData = attendance?.filter((item: any) => 
    item.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item._id.day.includes(searchTerm)
  ) || [];

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const currentData = filteredData.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '--:--:--';
    try {
      return format(new Date(dateStr), 'HH:mm:ss');
    } catch {
      return '--:--:--';
    }
  };

  const getStatusColor = (hours: number) => {
    if (hours >= 8) return 'text-green-600';
    if (hours >= 4) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('time_attendance_title')}
        description={t('attendance_desc')}
        portalName={t('hr_portal_name' as any)}
      >
        <button className="h-12 bg-white border border-[#E1E8ED] hover:bg-gray-50 text-[#262626] font-bold font-sans uppercase text-[10px] tracking-widest px-8 transition-all flex items-center space-x-2">
          <Download size={16} />
          <span>{t('export_csv')}</span>
        </button>
      </PageHeader>

      {/* Stats Summary Area */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         <Card className="p-6 border-none shadow-sm">
            <div className="flex items-center space-x-4">
               <div className="w-12 h-12 bg-blue-50 text-[#4680FF] rounded-2xl flex items-center justify-center">
                  <User size={24} />
               </div>
               <div>
                  <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('active_today')}</p>
                  <p className="text-2xl font-black text-[#262626]">{attendance?.length || 0}</p>
               </div>
            </div>
         </Card>
         <Card className="p-6 border-none shadow-sm">
            <div className="flex items-center space-x-4">
               <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center">
                  <Timer size={24} />
               </div>
               <div>
                  <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('avg_hours')}</p>
                  <p className="text-2xl font-black text-[#262626]">8.4h</p>
               </div>
            </div>
         </Card>
         <Card className="p-6 border-none shadow-sm md:col-span-2">
            <div className="flex items-center justify-between h-full">
               <div className="flex -space-x-3 overflow-hidden px-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="inline-block h-10 w-10 rounded-full ring-4 ring-white bg-gray-200 border border-gray-100" />
                  ))}
               </div>
               <div className="text-right px-4">
                  <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('late_arrivals')}</p>
                  <p className="text-lg font-bold text-red-500">3 {t('notifications_sent')}</p>
               </div>
            </div>
         </Card>
      </div>

      <Card className="p-0 border-none shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#F8F9FA] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={18} />
            <Input 
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={t('attendance_search_placeholder')}
              className="pl-12 h-12 border-[#F0F0F0] text-sm font-medium"
            />
          </div>
          <div className="flex items-center space-x-2">
             <button className="p-3 bg-[#F8F9FA] text-[#8C8C8C] hover:text-[#4680FF] transition-all">
                <Filter size={20} />
             </button>
             <button className="p-3 bg-[#F8F9FA] text-[#8C8C8C] hover:text-[#4680FF] transition-all">
                <Calendar size={20} />
             </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('personnel_header')}</th>
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('date_header')}</th>
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('checkin_header')}</th>
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('checkout_header')}</th>
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('total_hours_header')}</th>
                <th className="px-6 py-4 text-[10px] font-black text-[#8C8C8C] uppercase tracking-[0.2em]">{t('status_header')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F9FA]">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded-lg w-full" /></td>
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr>
                   <td colSpan={6} className="px-6 py-20 text-center">
                      <div className="space-y-3 opacity-30">
                         <TableIcon size={48} className="mx-auto" />
                         <p className="text-sm font-bold uppercase tracking-widest">{t('no_attendance_records')}</p>
                      </div>
                   </td>
                </tr>
              ) : (
                currentData.map((row: any, i: number) => (
                  <tr key={i} className="hover:bg-blue-50/10 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-3">
                         <div className="w-8 h-8 bg-[#F0F4FF] text-[#4680FF] rounded-lg flex items-center justify-center font-bold text-xs">
                            {row.full_name.charAt(0)}
                         </div>
                         <span className="text-sm font-bold text-[#262626] font-sans">{row.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-mono text-[#8C8C8C]">{row._id.day}</span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-2 text-green-600">
                        <ArrowRight size={14} />
                        <span className="text-sm font-bold font-mono">{formatTime(row.check_in)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-2 text-red-400">
                        <LogOut size={14} className="rotate-180" />
                        <span className="text-sm font-bold font-mono">{formatTime(row.check_out)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center space-x-2">
                        <Clock size={14} className="text-[#BFBFBF]" />
                        <span className={`text-sm font-black font-sans ${getStatusColor(parseFloat(row.totalHours))}`}>
                          {row.totalHours}h
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      {parseFloat(row.totalHours) >= 8 ? (
                        <div className="inline-flex items-center space-x-1.5 bg-green-50 text-green-600 px-3 py-1 rounded-full border border-green-100">
                          <CheckCircle2 size={12} />
                          <span className="text-[10px] font-bold uppercase">{t('fulfilled')}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center space-x-1.5 bg-amber-50 text-amber-600 px-3 py-1 rounded-full border border-amber-100">
                          <Timer size={12} />
                          <span className="text-[10px] font-bold uppercase">{t('partial')}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && totalPages > 1 && (
          <div className="px-6 py-6 bg-[#F8F9FA] border-t border-[#F0F0F0]">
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
  );
}

// Internal Icon Fix
function LogOut({ size, className }: { size: number, className?: string }) {
   return (
      <svg 
         xmlns="http://www.w3.org/2000/svg" 
         width={size} 
         height={size} 
         viewBox="0 0 24 24" 
         fill="none" 
         stroke="currentColor" 
         strokeWidth="2" 
         strokeLinecap="round" 
         strokeLinejoin="round" 
         className={className}
      >
         <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
         <polyline points="16 17 21 12 16 7" />
         <line x1="21" x2="9" y1="12" y2="12" />
      </svg>
   );
}
