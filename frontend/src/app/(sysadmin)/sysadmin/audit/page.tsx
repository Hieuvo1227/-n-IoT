'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Search, Filter, History, ChevronRight, FileSearch, Trash2, Download, WifiOff, Clock } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { SkeletonTableRow } from '@/components/shared/Skeleton';
import { useDebounce } from '@/hooks/useDebounce';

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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedActor, filters.role, filters.method, filters.status]); // Auto-fetch when debounced actor or selects change

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const getEventDescription = (log: any) => {
    const { method, endpoint, payload } = log;
    
    // Helper to get name from payload
    const getTargetName = () => payload?.full_name || payload?.name || payload?.label || '';
    const name = getTargetName();

    if (endpoint.includes('/api/users')) {
      if (method === 'POST') return `Cấp quyền nhân sự mới: ${name || 'Quản lý'}`;
      if (method === 'DELETE') return `Xóa tài khoản nhân sự hệ thống`;
      if (method === 'PATCH') return `Cập nhật định danh nhân sự: ${name}`;
    }
    
    if (endpoint.includes('/api/settings')) {
      if (endpoint.includes('/purge-logs')) return 'Thực hiện xóa toàn bộ nhật ký kiểm tra';
      if (method === 'PATCH') return 'Điều chỉnh tham số kiến trúc hệ thống';
    }

    if (endpoint.includes('/api/roles')) {
      if (method === 'POST') return `Thiết lập ma trận truy cập mới: ${name}`;
      if (method === 'DELETE') return 'Hủy bỏ quy tắc truy cập';
    }

    if (endpoint.includes('/api/zones')) {
      if (method === 'POST') return `Kích hoạt khu vực hoạt động mới: ${name}`;
      if (method === 'DELETE') return 'Loại bỏ khu vực khỏi hệ thống';
    }

    if (endpoint.includes('/api/nodes')) {
       if (method === 'POST') return `Đăng ký nút IoT mới: ${name}`;
       if (method === 'DELETE') return 'Gỡ bỏ nút IoT';
    }

    if (endpoint.includes('/api/auth/login')) return 'Truy cập hệ thống (Đăng nhập)';

    return `${method} ${endpoint.split('/')[2] || 'Hệ thống'}`;
  };

  const getStatusLabel = (code: number) => {
    if (code >= 200 && code < 300) return 'THÀNH CÔNG';
    if (code === 401) return 'LỖI XÁC THỰC';
    if (code === 403) return 'BỊ TỪ CHỐI';
    if (code === 404) return 'KHÔNG TÌM THẤY';
    if (code >= 400 && code < 500) return 'YÊU CẦU SAI';
    return 'LỖI HỆ THỐNG';
  };

  const formatPayload = (payload: any) => {
    if (!payload || JSON.stringify(payload) === '{}') return 'Không có dữ liệu';
    
    // If it's just an ID or a simple key
    const keys = Object.keys(payload);
    if (keys.length === 1) {
      return `${keys[0].toUpperCase()}: ${payload[keys[0]]}`;
    }

    // Show first 2 keys
    return keys.slice(0, 2).map(k => `${k}: ${payload[k]}`).join(', ') + (keys.length > 2 ? '...' : '');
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

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-10">
      <PageHeader 
        title={t('audit_logs' as any) || "Nhật ký Hoạt động Hệ thống"}
        description="Sổ cái bất biến cho tất cả các hành động quản trị và can thiệp an ninh. Theo dõi các hoạt động liên kết danh tính 24/7/365."
        portalName="QUẢN TRỊ"
      >
        <Button onClick={() => fetchLogs()} variant="ghost" className="h-12 border-[#F0F0F0] font-bold font-sans uppercase text-[10px] tracking-[0.3em] px-8 rounded-none shadow-sm group">
           <History size={18} className="mr-2 text-[#8C8C8C] group-hover:text-[#4680FF] transition-colors" />
           Làm mới dữ liệu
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
                placeholder="Tìm kiếm danh tính người thực hiện..." 
                className="w-full h-12 pl-12 pr-6 bg-[#F8F9FA] border-none rounded-none text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]"
              />
           </div>
           <select 
             value={filters.role}
             onChange={(e) => setFilters({...filters, role: e.target.value})}
             className="h-12 px-6 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none"
           >
              <option value="">Tất cả vai trò an ninh</option>
              <option value="SUPER_ADMIN">Chỉ Quản trị viên cấp cao</option>
              <option value="HR">Hoạt động Nhân sự</option>
              <option value="SECURITY">An ninh hiện trường</option>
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
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Phương thức HTTP:</span>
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
              <span className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Mức độ kết quả:</span>
              <select 
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
              >
                 <option value="">Tất cả kết quả</option>
                 <option value="SUCCESS">Thành công (2xx)</option>
                 <option value="ERROR">Lỗi (4xx+)</option>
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
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Sự kiện Hoạt động</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] w-fit whitespace-nowrap">Người thực hiện</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C]">Tài nguyên Mục tiêu</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] w-fit whitespace-nowrap">Thời gian</th>
                  <th className="px-4 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] text-right w-fit whitespace-nowrap">Kết quả</th>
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
                          <p className="text-[10px] font-bold font-sans uppercase tracking-[0.4em]">Không có sự kiện nào được ghi lại</p>
                       </div>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="group hover:bg-[#F8F9FA] transition-all cursor-pointer">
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
                            <span className="text-[9px] font-bold text-[#4680FF] uppercase tracking-[0.15em] mt-1">{log.actor_role}</span>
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
      </div>
    </div>
  );
}
