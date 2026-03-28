'use client';

import React from 'react';
import useSWR from 'swr';
import { Activity, Clock, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function AccessLogsTab() {
  const { data: logs, error } = useSWR('/access-logs/my', fetcher);

  if (error) return (
    <Card className="p-8 text-center text-red-500">
      <AlertCircle className="mx-auto mb-4" size={32} />
      <p className="text-[10px] font-bold uppercase tracking-widest">Không thể tải nhật ký truy cập.</p>
    </Card>
  );

  if (!logs) return (
    <div className="space-y-4 animate-pulse">
      {Array(5).fill(0).map((_, i) => (
        <div key={i} className="h-20 bg-gray-50 rounded-none border border-gray-100" />
      ))}
    </div>
  );

  return (
    <Card title="Nhật ký Hoạt động" description="Lịch sử xác thực thực tế từ các điểm truy cập trong tòa nhà.">
      <div className="mt-6 space-y-4">
        {logs.length === 0 ? (
          <div className="p-12 text-center bg-gray-50 border border-dashed border-gray-200">
             <Activity className="mx-auto text-gray-300 mb-4" size={32} />
             <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Chưa có dữ liệu truy cập nào được ghi nhận.</p>
          </div>
        ) : (
          logs.map((log: any, index: number) => (
            <div key={log.id || `log-${index}`} className="group p-5 bg-white border border-[#F0F0F0] hover:border-[#4680FF]/30 transition-all flex items-center justify-between">
               <div className="flex items-center space-x-5">
                  <div className={`w-12 h-12 rounded-none flex items-center justify-center ${log.status === 'GRANTED' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                     {log.status === 'GRANTED' ? <ShieldCheck size={20} /> : <AlertCircle size={20} />}
                  </div>
                  <div>
                     <div className="flex items-center space-x-2">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 ${log.status === 'GRANTED' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                           {log.status === 'GRANTED' ? 'Hợp lệ' : 'Bị từ chối'}
                        </span>
                        <h4 className="text-sm font-bold text-[#262626] font-display">Điểm truy cập: {log.device?.device_name || 'Cổng Chính'}</h4>
                     </div>
                     <div className="flex items-center space-x-4 mt-2">
                        <div className="flex items-center space-x-1 text-[#8C8C8C]">
                           <Clock size={12} />
                           <span className="text-[10px] font-bold uppercase tracking-tight">
                              {log.timestamp ? format(new Date(log.timestamp), 'HH:mm:ss - dd/MM/yyyy', { locale: vi }) : 'KHÔNG RÕ'}
                           </span>
                        </div>
                        <div className="flex items-center space-x-1 text-[#8C8C8C]">
                           <MapPin size={12} />
                           <span className="text-[10px] font-bold uppercase tracking-tight">{log.device?.zone?.zone_name || 'Vùng 1'}</span>
                        </div>
                     </div>
                  </div>
               </div>
               <div className="text-right hidden md:block">
                  <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest mb-1">Risk Score</p>
                  <p className={`text-lg font-black font-mono ${log.risk_score > 50 ? 'text-red-500' : 'text-emerald-500'}`}>{log.risk_score}</p>
               </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
