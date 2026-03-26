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
  MapPin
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
      toast({
        title: t('error'),
        message: editingId ? t('update_failed_msg') : t('create_failed_msg' as any) || 'Failed to create rule.',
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
        toast({
          title: t('system_error' as any),
          message: t('error' as any),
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

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {
         </Card>
      </div>

       <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingId(null);
        }}
        title={editingId ? t('edit_policy') : t('define_new_policy')}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('target_role')}>
              <Select 
                value={formData.role_id}
                onChange={(e) => setFormData({...formData, role_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">{t('select_role')}</option>
                {Array.isArray(roles) && roles.map(r => {
                  const roleKey = `${r.role_name.toLowerCase()}_role` as any;
                  const roleLabel = t(roleKey);
                  const roleText = roleLabel === roleKey ? r.role_name : roleLabel;
                  return <option key={r.id} value={r.id}>{roleText}</option>;
                })}
              </Select>
            </FormField>
            <FormField label={t('target_zone')}>
              <Select 
                value={formData.zone_id}
                onChange={(e) => setFormData({...formData, zone_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">{t('select_zone')}</option>
                {Array.isArray(zones) && zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>

          <div className="space-y-3">
            <label className="text-[11px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">{t('allowed_days')}</label>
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
            <FormField label={t('start_time')}>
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
            <FormField label={t('end_time')}>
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
                {editingId ? t('save_changes_btn') : t('create_access_rule')}
             </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
