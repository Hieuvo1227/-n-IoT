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
  Edit2,
  MapPin,
  Ghost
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
import { useDebounce } from '@/hooks';
import { getFriendlyErrorMessage } from '@/lib/error-handler';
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
  is_active?: boolean;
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

const AccessRuleCard = ({ rule, handleEdit, handleDelete, t, language, toast }: {
  rule: AccessRule;
  handleEdit: (rule: AccessRule) => void;
  handleDelete: (id: number) => void;
  t: any;
  language: any;
  toast: any;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const roleKey = `${rule.role.role_name.toLowerCase()}_role` as any;
  const roleLabel = t(roleKey);
  const roleText = roleLabel === roleKey ? rule.role.role_name : roleLabel;

  return (
    <Card 
      key={rule.id} 
      className={`group bg-transparent border border-[#E8E8E8] rounded-xl ${isExpanded ? 'p-8 col-span-1 sm:col-span-2 lg:col-span-2' : 'p-4'} hover:shadow-2xl hover:shadow-[#4680FF]/10 transition-all duration-500 flex flex-col justify-between min-h-[160px] relative overflow-hidden shadow-sm`}
    >
      <div className="absolute -top-24 -right-24 w-32 h-32 bg-[#4680FF]/5 rounded-full blur-3xl group-hover:bg-[#4680FF]/10 transition-colors duration-500" />
      
      <div className="relative">
        <div className={`flex justify-between items-start ${isExpanded ? 'mb-6' : 'mb-2'}`}>
          <div className={`${isExpanded ? 'w-14 h-14' : 'w-10 h-10'} bg-[#4680FF]/10 rounded-xl flex items-center justify-center text-[#4680FF] group-hover:scale-110 transition-transform duration-500`}>
            <ShieldCheck size={isExpanded ? 28 : 20} />
          </div>
          <div className="flex flex-col items-end space-y-1">
            <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
               <button onClick={() => handleEdit(rule)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all rounded-lg">
                  <Edit2 size={14} />
               </button>
               <button onClick={() => handleDelete(rule.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all rounded-lg">
                  <Trash2 size={14} />
               </button>
            </div>
            {isExpanded && <span className="text-[10px] font-black tracking-widest text-[#BFBFBF] uppercase">ID: #{rule.id}</span>}
          </div>
        </div>

        <div className="space-y-1 mb-2">
          <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">
            {roleText}
          </p>
          <h3 className={`${isExpanded ? 'text-2xl' : 'text-sm'} font-black text-[#262626] tracking-tight group-hover:text-[#4680FF] transition-colors duration-300 truncate`}>
            {rule.zone.zone_name}
          </h3>
        </div>

        {isExpanded && (
          <div className="space-y-4 pt-6 border-t border-[#F5F5F5] mt-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('allowed_days')}</span>
              <WeekDaysBadge allowedDays={rule.allowed_days} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('time')}</span>
              <div className="flex items-center bg-[#F8F9FA] px-4 py-2 rounded-xl text-xs font-black text-[#262626] border border-[#F0F0F0]">
                <Clock size={12} className="mr-2 text-[#4680FF]" />
                {rule.start_time.substring(0, 5)} — {rule.end_time.substring(0, 5)}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`mt-auto pt-3 border-t border-[#F8F9FA] flex items-center justify-between ${isExpanded ? 'mt-6' : ''}`}>
         <span className="px-2 py-0.5 text-[8px] font-bold uppercase rounded-none bg-green-50 text-green-600">Active</span>
         <button onClick={() => setIsExpanded(!isExpanded)} className="text-[8px] font-black text-[#4680FF] uppercase tracking-widest hover:underline">
            {isExpanded ? 'Thu gọn' : 'Chi tiết'}
         </button>
      </div>
    </Card>
  );
};

const WeekDaysBadge: React.FC<{ allowedDays: string[] }> = ({ allowedDays }) => {
  return (
    <div className="flex items-center space-x-1">
      {DAYS_OF_WEEK.map((day) => {
        const isActive = allowedDays.includes(day.value);
        return (
          <div 
            key={day.value}
            className={`w-7 h-7 rounded-sm flex items-center justify-center text-[9px] font-bold transition-all border ${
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
  const { t, language } = useTranslation();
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
            limit: 5,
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
        title: t('policy_validation' as any) || 'Policy Validation',
        message: t('select_at_least_one_day' as any) || 'Please select at least one day.',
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
          title: t('policy_updated' as any),
          message: t('policy_updated_msg' as any).replace('{name}', ''),
          variant: 'success'
        });
      } else {
        await apiClient.post('/access-rules', payload);
        toast({
          title: t('policy_committed' as any),
          message: t('policy_committed_msg' as any).replace('{name}', ''),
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
      const friendlyMsg = getFriendlyErrorMessage(error, language);
      toast({
        title: t('error'),
        message: friendlyMsg,
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: t('purge' as any),
      message: t('purge_policy_confirm' as any).replace('{name}', ''),
      type: 'warning',
      confirmText: t('confirm_deletion' as any)
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/access-rules/${id}`);
        toast({
          title: t('deleted' as any),
          message: t('success' as any),
          variant: 'success'
        });
        fetchData();
      } catch (error) {
        console.error('Delete failed', error);
        const friendlyMsg = getFriendlyErrorMessage(error, language);
        toast({
          title: t('system_error' as any),
          message: friendlyMsg,
          variant: 'error'
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('access_rules')}
        description={t('access_policy_description')}
        portalName={t('sysadmin_portal_name')}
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
          <span>{t('define_new_policy')}</span>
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
            placeholder={t('search_zones_placeholder')} 
            className="w-full h-12 pl-12 pr-6 bg-white border border-[#F0F0F0] rounded-xl text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:border-[#4680FF]/50 transition-all placeholder:text-[#BFBFBF] shadow-sm"
          />
        </div>
        <select 
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-12 px-6 bg-white border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none shadow-sm"
        >
          <option value="">{t('all_roles')}</option>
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
          <option value="">{t('all_zones' as any) || 'All Zones'}</option>
          {Array.isArray(zones) && zones.map(z => <option key={z.id} value={z.id.toString()}>{z.zone_name}</option>)}
        </select>
      </div>

      <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="animate-pulse bg-white/50 border border-gray-100 rounded-xl p-4 h-[180px] flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 bg-gray-100 rounded-xl" />
                <div className="w-16 h-4 bg-gray-100 rounded-lg" />
              </div>
              <div className="space-y-2">
                <div className="w-full h-6 bg-gray-100 rounded-lg" />
                <div className="w-2/3 h-4 bg-gray-100 rounded-md" />
              </div>
              <div className="w-full h-8 bg-gray-100 rounded-lg" />
            </Card>
          ))
        ) : rules.length === 0 ? (
          <div className="col-span-full py-24 bg-transparent border border-[#E8E8E8] rounded-xl flex flex-col items-center justify-center space-y-6 shadow-sm">
             <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                <Ghost size={40} strokeWidth={1.5} />
             </div>
             <div className="text-center space-y-2">
                <p className="text-sm font-black text-[#262626] uppercase tracking-widest">Không có Dữ liệu</p>
                <p className="text-[11px] font-bold text-[#8C8C8C] max-w-xs mx-auto uppercase tracking-wider leading-relaxed">Không tìm thấy chính sách truy cập nào. Hãy thử điều chỉnh bộ lọc.</p>
             </div>
             <Button 
                variant="outline" 
                onClick={() => {setSearchQuery(''); setRoleFilter(''); setZoneFilter('');}}
                className="rounded-xl px-8 border-[#F0F0F0] text-[#262626] font-bold hover:bg-[#F8F9FA] text-[10px] uppercase tracking-widest"
             >
               Clear All Filters
             </Button>
          </div>
        ) : (
          rules.map((rule) => (
            <AccessRuleCard 
              key={rule.id}
              rule={rule}
              handleEdit={handleEdit}
              handleDelete={handleDelete}
              t={t}
              language={language}
              toast={toast}
            />
          ))
        )}
      </div>

      <div className="mt-8 flex justify-center">
        <Pagination 
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingId ? t('edit_policy' as any) : t('define_new_policy')}
      >
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('target_role' as any) || 'Vai trò Áp dụng'} required>
              <Select
                value={formData.role_id}
                onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                required
              >
                <option value="">{t('select_role')}</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.role_name}</option>
                ))}
              </Select>
            </FormField>

            <FormField label={t('target_zone' as any) || 'Khu vực Kiểm soát'} required>
              <Select
                value={formData.zone_id}
                onChange={(e) => setFormData({ ...formData, zone_id: e.target.value })}
                required
              >
                <option value="">{t('select_zone')}</option>
                {zones.map(z => (
                  <option key={z.id} value={z.id}>{z.zone_name}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('allowed_days')}</label>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map((day) => {
                const isActive = formData.allowed_days.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => handleToggleDay(day.value)}
                    className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg border transition-all ${
                      isActive 
                        ? 'bg-[#4680FF] border-[#4680FF] text-white' 
                        : 'bg-white border-[#F0F0F0] text-[#BFBFBF] hover:border-[#4680FF]/30'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('start_time')} required>
              <Input
                type="time"
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                required
              />
            </FormField>
            <FormField label={t('end_time')} required>
              <Input
                type="time"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                required
              />
            </FormField>
          </div>

          <div className="pt-6 flex space-x-3">
            <Button 
              type="button" 
              variant="outline" 
              className="flex-1 h-12 text-[10px] uppercase font-bold tracking-widest rounded-xl"
              onClick={() => setIsModalOpen(false)}
            >
              Hủy bỏ
            </Button>
            <Button 
              type="submit" 
              loading={submitLoading}
              className="flex-1 h-12 bg-[#4680FF] text-white text-[10px] uppercase font-bold tracking-widest rounded-xl"
            >
              {editingId ? t('update_policy' as any) : t('commit_policy' as any)}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
