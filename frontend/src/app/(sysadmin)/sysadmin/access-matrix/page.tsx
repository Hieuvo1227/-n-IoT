'use client';

import React, { useEffect, useState } from 'react';
import { 
  ShieldAlert, 
  BadgeCheck, 
  Lock, 
  ShieldCheck, 
  Zap, 
  Plus, 
  Trash2, 
  Calendar, 
  Clock, 
  ChevronRight,
  Filter,
  Check,
  Search,
  X,
  AlertTriangle,
  Edit2
} from 'lucide-react';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/shared/Button';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks/useDebounce';
import { Pagination } from '@/components/shared/Pagination';

interface Role {
  id: number;
  role_name: string;
}

interface Zone {
  id: number;
  zone_name: string;
  risk_level: string;
}

interface AccessRule {
  id: number;
  zone: Zone;
  role: Role;
  allowed_days: string[];
  start_time: string;
  end_time: string;
}

const DAYS_OF_WEEK = [
  { label: 'T2', value: 'MON' },
  { label: 'T3', value: 'TUE' },
  { label: 'T4', value: 'WED' },
  { label: 'T5', value: 'THU' },
  { label: 'T6', value: 'FRI' },
  { label: 'T7', value: 'SAT' },
  { label: 'CN', value: 'SUN' },
];

const WeekDaysBadge: React.FC<{ allowedDays: string[] }> = ({ allowedDays }) => {
  return (
    <div className="flex items-center space-x-1">
      {DAYS_OF_WEEK.map((day) => {
        const isActive = allowedDays.includes(day.value);
        return (
          <div 
            key={day.value}
            className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all border ${
              isActive 
                ? 'bg-[#4680FF] border-[#4680FF] text-white shadow-sm' 
                : 'bg-white border-[#F0F0F0] text-[#BFBFBF]'
            }`}
          >
            {day.label}
          </div>
        );
      })}
    </div>
  );
};

export default function AccessMatrixPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [rules, setRules] = useState<AccessRule[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const debouncedSearch = useDebounce(searchQuery, 500);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, roleFilter, zoneFilter]);

  // Form State
  const [formData, setFormData] = useState({
    role_id: '',
    zone_id: '',
    allowed_days: [] as string[],
    start_time: '08:00',
    end_time: '18:00',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [rulesRes, rolesRes, zonesRes] = await Promise.all([
        apiClient.get('/access-rules', {
          params: {
            page: currentPage,
            limit: 10,
            search: debouncedSearch,
            roleId: roleFilter || undefined,
            zoneId: zoneFilter || undefined
          }
        }),
        apiClient.get('/roles'),
        apiClient.get('/zones'),
      ]);
      setRules(rulesRes.data.data);
      setTotalPages(rulesRes.data.meta.totalPages);
      setTotalItems(rulesRes.data.meta.total);
      setRoles(rolesRes.data.data || rolesRes.data);
      setZones(zonesRes.data.data || zonesRes.data);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentPage, debouncedSearch, roleFilter, zoneFilter]);

  const handleToggleDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      allowed_days: prev.allowed_days.includes(day)
        ? prev.allowed_days.filter(d => d !== day)
        : [...prev.allowed_days, day]
    }));
  };

  const handleEdit = (rule: AccessRule) => {
    setEditingId(rule.id);
    setFormData({
      role_id: rule.role.id.toString(),
      zone_id: rule.zone.id.toString(),
      allowed_days: rule.allowed_days,
      start_time: rule.start_time.substring(0, 5),
      end_time: rule.end_time.substring(0, 5),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.allowed_days.length === 0) {
      toast({
        title: 'Xác thực chính sách',
        message: 'Vui lòng chọn ít nhất một ngày cho quy tắc truy cập này.',
        variant: 'error'
      });
      return;
    }

    try {
      setSubmitLoading(true);
      const payload = {
        ...formData,
        role_id: Number(formData.role_id),
        zone_id: Number(formData.zone_id),
      };

      if (editingId) {
        await apiClient.patch(`/access-rules/${editingId}`, payload);
        toast({
          title: 'Đã cập nhật quy tắc',
          message: 'Chính sách truy cập đã được lưu thay đổi thành công.',
          variant: 'success'
        });
      } else {
        await apiClient.post('/access-rules', payload);
        toast({
          title: 'Đã khởi tạo quy tắc',
          message: 'Chính sách truy cập mới đã được áp dụng vào hệ thống an ninh.',
          variant: 'success'
        });
      }
      
      fetchData();
      setIsModalOpen(false);
      setEditingId(null);
      setFormData({
        role_id: '',
        zone_id: '',
        allowed_days: [],
        start_time: '08:00',
        end_time: '18:00',
      });
    } catch (error) {
      console.error('Submission failed', error);
      toast({
        title: 'Lỗi hệ thống',
        message: editingId ? 'Không thể cập nhật quy tắc truy cập.' : 'Không thể tạo quy tắc truy cập. Vui lòng kiểm tra xem đối tượng và khu vực đã được chọn chưa.',
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Hủy bỏ chính sách',
      message: 'Bạn có chắc chắn muốn xóa quy tắc truy cập này không? Điều này có thể ảnh hưởng đến việc quy định ra vào các khu vực vật lý.',
      type: 'warning',
      confirmText: 'Xác nhận xóa'
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/access-rules/${id}`);
        toast({
          title: 'Đã xóa chính sách',
          message: 'Quy tắc truy cập đã được hủy bỏ thành công.',
          variant: 'success'
        });
        fetchData();
      } catch (error) {
        console.error('Delete failed', error);
        toast({
          title: 'Lỗi hệ thống',
          message: 'Không thể hủy bỏ chính sách. Quy tắc có thể đang được tham chiếu trong các bản ghi hoạt động.',
          variant: 'error'
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('access_rules' as any)}
        description="Cấu hình Quy tắc - Định nghĩa các chính sách truy cập an ninh toàn cầu. Trạng thái hệ thống: Đang hoạt động."
        portalName="SYSADMIN"
      >
        <button 
          onClick={() => {
            setEditingId(null);
            setFormData({
              role_id: '',
              zone_id: '',
              allowed_days: [],
              start_time: '08:00',
              end_time: '18:00',
            });
            setIsModalOpen(true);
          }}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-3 border-b-4 border-[#004AEB]"
        >
          <Plus size={16} />
          <span>Thêm Quy tắc mới</span>
        </button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2 relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
          <input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            type="text" 
            placeholder="Tìm kiếm đối tượng hoặc khu vực..." 
            className="w-full h-12 pl-12 pr-6 bg-white border border-[#F0F0F0] rounded-xl text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:border-[#4680FF]/50 transition-all placeholder:text-[#BFBFBF] shadow-sm"
          />
        </div>
        <select 
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-12 px-6 bg-white border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none shadow-sm"
        >
          <option value="">Tất cả đối tượng</option>
          {Array.isArray(roles) && roles.map(r => {
            const roleKey = `${r.role_name.toLowerCase()}_role` as any;
            const roleLabel = t(roleKey);
            const roleText = roleLabel === roleKey ? r.role_name : roleLabel;
            return <option key={r.id} value={r.id.toString()}>{roleText}</option>;
          })}
        </select>
        <select 
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="h-12 px-6 bg-white border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none shadow-sm"
        >
          <option value="">Tất cả khu vực</option>
          {Array.isArray(zones) && zones.map(z => <option key={z.id} value={z.id.toString()}>{z.zone_name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-8">
         <Card className="overflow-hidden p-0 border-[#F0F0F0]">
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Đối tượng</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Khu vực áp dụng</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Lịch trình (Ngày)</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Khung giờ</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em] text-center">Thao tác</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F9FA]">
                     {loading ? (
                       Array(10).fill(0).map((_, i) => (
                         <tr key={i} className="animate-pulse">
                           <td colSpan={5} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded w-full" /></td>
                         </tr>
                       ))
                     ) : rules.length === 0 ? (
                       <tr>
                         <td colSpan={5} className="px-6 py-20 text-center">
                            <div className="flex flex-col items-center space-y-3">
                               <div className="w-12 h-12 bg-[#F8F9FA] rounded-xl flex items-center justify-center text-[#BFBFBF]">
                                  <ShieldAlert size={24} />
                               </div>
                               <p className="text-sm font-bold text-[#8C8C8C]">Không tìm thấy quy tắc nào phù hợp.</p>
                               {(searchQuery || roleFilter || zoneFilter) && (
                                 <button 
                                   onClick={() => { setSearchQuery(''); setRoleFilter(''); setZoneFilter(''); }}
                                   className="text-[10px] font-bold font-sans text-[#4680FF] uppercase tracking-widest underline decoration-2 underline-offset-4"
                                 >
                                   Xóa tất cả bộ lọc
                                 </button>
                               )}
                            </div>
                         </td>
                       </tr>
                     ) : rules.map((rule) => {
                        const riskColors: any = {
                          HIGH: 'bg-red-50 text-red-600 border-red-100',
                          MEDIUM: 'bg-amber-50 text-amber-600 border-amber-100',
                          LOW: 'bg-green-50 text-green-600 border-green-100'
                        };
                        
                        const roleKey = `${rule.role?.role_name.toLowerCase()}_role` as any;
                        const roleLabel = t(roleKey);
                        const roleDisplay = roleLabel === roleKey ? rule.role?.role_name : roleLabel;

                        return (
                        <tr key={rule.id} className="hover:bg-[#F8F9FA]/50 transition-colors group">
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-3">
                                 <div className="w-8 h-8 bg-[#F0F4FF] rounded-lg flex items-center justify-center">
                                    <ShieldCheck size={14} className="text-[#4680FF]" />
                                 </div>
                                 <span className="text-sm font-bold text-[#262626]">{roleDisplay}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-3">
                                 <div className="flex flex-col">
                                    <span className="text-sm font-bold text-[#262626]">{rule.zone?.zone_name}</span>
                                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm text-[9px] font-bold border mt-1 w-fit ${riskColors[rule.zone?.risk_level] || 'bg-gray-50 text-gray-500'}`}>
                                       {rule.zone?.risk_level} LEVEL
                                    </span>
                                 </div>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <WeekDaysBadge allowedDays={rule.allowed_days} />
                           </td>
                           <td className="px-6 py-5">
                              <div className="inline-flex items-center space-x-2 px-3 py-1.5 bg-[#F8F9FA] border border-[#F0F0F0] rounded-full text-[#262626]">
                                 <Clock size={12} className="text-[#4680FF]" />
                                 <span className="text-xs font-bold font-mono tracking-tight">{rule.start_time.substring(0, 5)} - {rule.end_time.substring(0, 5)}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5 text-center">
                              <div className="flex items-center justify-center space-x-1">
                                <button 
                                  onClick={() => handleEdit(rule)}
                                  className="p-2 text-[#BFBFBF] hover:text-[#4680FF] hover:bg-[#F0F4FF] rounded-lg transition-all"
                                  title="Chỉnh sửa"
                                >
                                   <Edit2 size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDelete(rule.id)}
                                  className="p-2 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                  title="Xóa"
                                >
                                   <Trash2 size={16} />
                                </button>
                              </div>
                           </td>
                        </tr>
                      )})}
                  </tbody>
               </table>
            </div>

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
               <div className="px-6 py-4 border-t border-[#F0F0F0] bg-white">
                  <Pagination 
                     currentPage={currentPage}
                     totalPages={totalPages}
                     onPageChange={setCurrentPage}
                     totalItems={totalItems}
                     itemsPerPage={10}
                  />
               </div>
            )}
         </Card>
      </div>

       <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingId(null);
        }}
        title={editingId ? "Cập nhật quy tắc truy cập" : "Trình tạo quy tắc truy cập"}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Đối tượng (Chức vụ người dùng)">
              <Select 
                value={formData.role_id}
                onChange={(e) => setFormData({...formData, role_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">Chọn chức vụ</option>
                {Array.isArray(roles) && roles.map(r => {
                  const roleKey = `${r.role_name.toLowerCase()}_role` as any;
                  const roleLabel = t(roleKey);
                  const roleText = roleLabel === roleKey ? r.role_name : roleLabel;
                  return <option key={r.id} value={r.id}>{roleText}</option>;
                })}
              </Select>
            </FormField>
            <FormField label="Khu vực áp dụng">
              <Select 
                value={formData.zone_id}
                onChange={(e) => setFormData({...formData, zone_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">Chọn khu vực</option>
                {Array.isArray(zones) && zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>

          <div className="space-y-3">
            <label className="text-[11px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Lịch trình thời gian (Ngày)</label>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map((day) => {
                const isSelected = formData.allowed_days.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => handleToggleDay(day.value)}
                    className={`flex-1 min-w-[60px] h-10 rounded-xl border transition-all flex items-center justify-center space-x-1 ${
                      isSelected 
                        ? 'bg-[#4680FF] border-[#4680FF] text-white shadow-lg shadow-[#4680FF]/25' 
                        : 'bg-white border-[#F0F0F0] text-[#8C8C8C] hover:border-[#4680FF]/30'
                    }`}
                  >
                    {isSelected && <Check size={12} />}
                    <span className="text-[10px] font-bold font-sans">{day.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Thời gian mở truy cập">
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={14} />
                <Input 
                  type="time" 
                  value={formData.start_time}
                  onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                  required
                  className="h-12 pl-11 bg-[#F8F9FA] border-none rounded-xl font-bold"
                />
              </div>
            </FormField>
            <FormField label="Thời gian đóng truy cập">
              <div className="relative">
                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={14} />
                <Input 
                  type="time" 
                  value={formData.end_time}
                  onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                  required
                  className="h-12 pl-11 bg-[#F8F9FA] border-none rounded-xl font-bold"
                />
              </div>
            </FormField>
          </div>

          <div className="pt-4">
             <Button
                type="submit"
                className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-xl shadow-lg shadow-[#4680FF]/15 transition-all"
                isLoading={submitLoading}
             >
                {editingId ? 'Lưu thay đổi chính sách' : 'Khởi tạo quy tắc truy cập'}
             </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
