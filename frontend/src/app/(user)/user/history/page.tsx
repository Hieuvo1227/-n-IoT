'use client';

import React, { useState, useEffect } from 'react';
import { History, ShieldAlert, CheckCircle2, ShieldOff, Search, Loader2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import apiClient from '@/lib/api-client';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function UserHistoryPage() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/access-logs/my');
      setLogs(res.data || []);
    } catch (e) {
      console.error('Failed to fetch user access logs', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filtered = logs.filter(l => 
    l.zone_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.deny_reason?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('smart_card' as any) || "Thông tin Xác thực Kỹ thuật số"}
        description="Giao diện thẻ ảo thông minh. Xuất trình mã này cho bất kỳ máy quét quang học nào để xác minh danh tính."
        portalName="CỔNG NGƯỜI DÙNG"
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-none shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Truy cập hợp lệ</p>
            <p className="text-2xl font-bold text-[#262626] mt-1">{loading ? '—' : logs.filter(l => l.status === 'GRANTED').length}</p>
          </div>
        </Card>
        <Card className="p-6 border-none shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-red-50 text-red-500 flex items-center justify-center">
            <ShieldOff size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Truy cập từ chối</p>
            <p className="text-2xl font-bold text-[#262626] mt-1">{loading ? '—' : logs.filter(l => l.status === 'DENIED').length}</p>
          </div>
        </Card>
        <Card className="p-6 border-none shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-500 flex items-center justify-center">
            <ShieldAlert size={24} />
          </div>
          <div>
            <div className="flex items-center justify-center space-x-2 py-2 px-4 bg-amber-50 border border-amber-100 text-amber-700 rounded-none">
               <ShieldAlert size={14} className="animate-pulse" />
               <span className="text-[10px] font-bold uppercase tracking-tighter">Đã báo cáo cho Bàn Quản trị</span>
            </div>
            <p className="text-2xl font-bold text-[#262626] mt-1">{loading ? '—' : logs.filter(l => l.risk_assessment?.risk_level === 'HIGH').length}</p>
          </div>
        </Card>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Tìm kiếm theo khu vực, lý do từ chối..."
          className="w-full pl-12 pr-4 py-4 bg-white border border-[#F0F0F0] text-sm font-bold text-[#262626] focus:ring-2 focus:ring-[#4680FF]/20 outline-none transition-all shadow-sm"
        />
      </div>

      <Card className="p-0 border-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
              <tr>
                <th className="px-6 py-4 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Thời gian</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Khu vực / Tòa nhà</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Trạng thái</th>
                <th className="px-6 py-4 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest text-right">Mức độ rủi ro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F9FA]">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center"><Loader2 className="animate-spin mx-auto text-[#BFBFBF]" size={24} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-[#BFBFBF] text-sm">Không có dữ liệu truy cập.</td></tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log._id || Math.random().toString()} className="hover:bg-[#F8F9FA] transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-[#262626]">{new Date(log.createdAt).toLocaleString('vi-VN')}</span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-[#262626]">{log.zone_name || 'Khu vực không xác định'}</p>
                      <p className="text-[11px] text-[#8C8C8C]">Device: {log.device_id}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest border ${
                        log.status === 'GRANTED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-500 border-red-100'
                      }`}>
                        {log.status === 'GRANTED' ? 'HỢP LỆ' : 'BỊ TỪ CHỐI'}
                      </span>
                      {log.deny_reason && (
                        <p className="text-[10px] text-red-500 mt-1 uppercase tracking-widest font-bold">{log.deny_reason}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {log.risk_assessment ? (
                        <>
                          <span className={`text-sm font-bold ${log.risk_assessment.risk_level === 'HIGH' ? 'text-red-500' : log.risk_assessment.risk_level === 'MEDIUM' ? 'text-amber-500' : 'text-emerald-500'}`}>
                            {log.risk_assessment.risk_score} / 100
                          </span>
                          <p className="text-[10px] text-[#8C8C8C] mt-1 uppercase">
                            Mức độ: {log.risk_assessment.risk_level === 'HIGH' ? 'CAO' : log.risk_assessment.risk_level === 'MEDIUM' ? 'TRUNG BÌNH' : 'THẤP'}
                          </p>
                        </>
                      ) : (
                        <span className="text-[10px] font-bold text-[#BFBFBF] uppercase">N/A</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
