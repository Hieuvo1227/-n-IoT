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
  AlertTriangle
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
  { label: 'Mon', value: 'MON' },
  { label: 'Tue', value: 'TUE' },
  { label: 'Wed', value: 'WED' },
  { label: 'Thu', value: 'THU' },
  { label: 'Fri', value: 'FRI' },
  { label: 'Sat', value: 'SAT' },
  { label: 'Sun', value: 'SUN' },
];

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

  const filteredRules = rules.filter(rule => {
    const matchesSearch = rule.role?.role_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         rule.zone?.zone_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === '' || rule.role?.id.toString() === roleFilter;
    const matchesZone = zoneFilter === '' || rule.zone?.id.toString() === zoneFilter;
    return matchesSearch && matchesRole && matchesZone;
  });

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
        apiClient.get('/access-rules'),
        apiClient.get('/roles'),
        apiClient.get('/zones'),
      ]);
      setRules(rulesRes.data);
      setRoles(rolesRes.data);
      setZones(zonesRes.data);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      allowed_days: prev.allowed_days.includes(day)
        ? prev.allowed_days.filter(d => d !== day)
        : [...prev.allowed_days, day]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.allowed_days.length === 0) {
      toast({
        title: 'Policy Validation',
        message: 'Please select at least one day for this access rule.',
        variant: 'error'
      });
      return;
    }

    try {
      setSubmitLoading(true);
      await apiClient.post('/access-rules', {
        ...formData,
        role_id: Number(formData.role_id),
        zone_id: Number(formData.zone_id),
      });
      toast({
        title: 'Rule Initialized',
        message: 'New access policy has been committed to the security engine.',
        variant: 'success'
      });
      fetchData();
    } catch (error) {
      console.error('Submission failed', error);
      toast({
        title: 'System Error',
        message: 'Failed to create access rule. Please check if the role and zone are selected.',
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const isConfirmed = await confirm({
      title: 'Decommission Policy',
      message: 'Are you sure you want to delete this access rule? This may affect personnel access to physical zones.',
      type: 'warning',
      confirmText: 'Confirm Deletion'
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/access-rules/${id}`);
        toast({
          title: 'Policy Removed',
          message: 'The access rule has been successfully decommissioned.',
          variant: 'success'
        });
        fetchData();
      } catch (error) {
        console.error('Delete failed', error);
        toast({
          title: 'Engine Error',
          message: 'Failed to decommission policy. Rule might be referenced in active logs.',
          variant: 'error'
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('access_rules' as any) || "Access Matrix Engine"}
        description="Rule Configuration - Define global security access policies. Engine status: Operational."
        portalName="SYSADMIN"
      >
        <button 
          onClick={() => setIsModalOpen(true)}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-3 border-b-4 border-[#004AEB]"
        >
          <Plus size={16} />
          <span>Add New Rule</span>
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
            placeholder="Search roles or zones..." 
            className="w-full h-12 pl-12 pr-6 bg-white border border-[#F0F0F0] rounded-xl text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none focus:border-[#4680FF]/50 transition-all placeholder:text-[#BFBFBF] shadow-sm"
          />
        </div>
        <select 
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-12 px-6 bg-white border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none shadow-sm"
        >
          <option value="">All Roles</option>
          {roles.map(r => <option key={r.id} value={r.id.toString()}>{r.role_name}</option>)}
        </select>
        <select 
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="h-12 px-6 bg-white border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none shadow-sm"
        >
          <option value="">All Zones</option>
          {zones.map(z => <option key={z.id} value={z.id.toString()}>{z.zone_name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-8">
         <Card className="overflow-hidden p-0 border-[#F0F0F0]">
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Subject (Role)</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Object (Zone)</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Condition (Days)</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Time Window</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em] text-center">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F9FA]">
                     {loading ? (
                       Array(5).fill(0).map((_, i) => (
                         <tr key={i} className="animate-pulse">
                           <td colSpan={5} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded w-full" /></td>
                         </tr>
                       ))
                     ) : filteredRules.length === 0 ? (
                       <tr>
                         <td colSpan={5} className="px-6 py-20 text-center">
                            <div className="flex flex-col items-center space-y-3">
                               <div className="w-12 h-12 bg-[#F8F9FA] rounded-xl flex items-center justify-center text-[#BFBFBF]">
                                  <ShieldAlert size={24} />
                               </div>
                               <p className="text-sm font-bold text-[#8C8C8C]">No matching rules found.</p>
                               {(searchQuery || roleFilter || zoneFilter) && (
                                 <button 
                                   onClick={() => { setSearchQuery(''); setRoleFilter(''); setZoneFilter(''); }}
                                   className="text-[10px] font-bold font-sans text-[#4680FF] uppercase tracking-widest underline decoration-2 underline-offset-4"
                                 >
                                   Clear All Filters
                                 </button>
                               )}
                            </div>
                         </td>
                       </tr>
                     ) : filteredRules.map((rule) => (
                        <tr key={rule.id} className="hover:bg-[#F8F9FA]/50 transition-colors group">
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-3">
                                 <div className="w-8 h-8 bg-[#F0F4FF] rounded-lg flex items-center justify-center">
                                    <ShieldCheck size={14} className="text-[#4680FF]" />
                                 </div>
                                 <span className="text-sm font-bold text-[#262626]">{rule.role?.role_name}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-2">
                                 <div className="w-2 h-2 rounded-full bg-[#4680FF] shadow-[0_0_8px_rgba(70,128,255,0.5)]" />
                                 <span className="text-sm font-bold text-[#262626]">{rule.zone?.zone_name}</span>
                                 <span className="text-[10px] font-bold font-sans text-[#BFBFBF] border border-[#F0F0F0] px-1.5 py-0.5 rounded uppercase">{rule.zone?.risk_level}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex flex-wrap gap-1">
                                 {rule.allowed_days.map((day) => (
                                    <span key={day} className="text-[9px] font-bold font-sans bg-white border border-[#F0F0F0] text-[#4680FF] px-2 py-0.5 rounded-md shadow-sm">
                                       {day}
                                    </span>
                                 ))}
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-2 text-[#262626]">
                                 <Clock size={12} className="text-[#BFBFBF]" />
                                 <span className="text-xs font-bold font-mono tracking-tight">{rule.start_time.substring(0, 5)} - {rule.end_time.substring(0, 5)}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5 text-center">
                              <button 
                                onClick={() => handleDelete(rule.id)}
                                className="p-2 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                              >
                                 <Trash2 size={16} />
                              </button>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Access Rule Builder"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Subject (User Role)">
              <Select 
                value={formData.role_id}
                onChange={(e) => setFormData({...formData, role_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">Select Role</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.role_name}</option>)}
              </Select>
            </FormField>
            <FormField label="Object (Physical Zone)">
              <Select 
                value={formData.zone_id}
                onChange={(e) => setFormData({...formData, zone_id: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">Select Zone</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>

          <div className="space-y-3">
            <label className="text-[11px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Temporal Conditions (Days)</label>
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
            <FormField label="Access Opens At">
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
            <FormField label="Access Resets At">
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
                Initialize Access Rule
             </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
