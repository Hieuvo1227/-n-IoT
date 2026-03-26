'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Plus, Edit2, Trash2, Calendar, Clock, MapPin, Users } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { useAuth } from '@/modules/auth/AuthContext';

interface AccessRule {
  id: string;
  rule_name: string;
  allowed_days: string;
  start_time: string;
  end_time: string;
  zone: { id: string; zone_name: string };
  role: { id: string; role_name: string };
}

export default function AccessRulesMatrixPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [rules, setRules] = useState<AccessRule[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AccessRule | null>(null);
  const [formData, setFormData] = useState({
    rule_name: '',
    zoneId: '',
    roleId: '',
    allowed_days: 'Mon,Tue,Wed,Thu,Fri',
    start_time: '08:00',
    end_time: '18:00',
  });

  const formatDays = (days: any) => {
    if (!days) return t('no_days_set' as any);
    
    // Convert to string safely if it's an array or other type
    const daysStr = Array.isArray(days) ? days.join(',') : String(days);
    const upperDays = daysStr.toUpperCase();

    const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    const foundDays: string[] = [];
    
    dayNames.forEach(d => {
      if (upperDays.includes(d)) {
        foundDays.push(d.charAt(0) + d.slice(1).toLowerCase().substring(0, 2));
      }
    });

    if (foundDays.length === 7) return t('every_day' as any);
    if (foundDays.length === 5 && foundDays.includes('Mon') && foundDays.includes('Fri')) return t('weekdays' as any);
    if (foundDays.length === 2 && foundDays.includes('Sat') && foundDays.includes('Sun')) return t('weekends' as any);
    
    return foundDays.join(', ');
  };

  const fetchData = async () => {
    try {
      const [rulesRes, zonesRes, rolesRes] = await Promise.all([
        apiClient.get('/access-rules'),
        apiClient.get('/zones'),
        apiClient.get('/roles'),
      ]);
      setRules(rulesRes.data.data || []);
      setZones(zonesRes.data.data || []);
      setRoles(rolesRes.data);
    } catch (error) {
      console.error('Data error', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = (rule?: AccessRule) => {
    if (rule) {
      setEditingRule(rule);
      setFormData({
        rule_name: rule.rule_name,
        zoneId: rule.zone?.id || '',
        roleId: rule.role?.id || '',
        allowed_days: rule.allowed_days,
        start_time: rule.start_time,
        end_time: rule.end_time,
      });
    } else {
      setEditingRule(null);
      setFormData({
        rule_name: '',
        zoneId: '',
        roleId: '',
        allowed_days: 'Monday,Tuesday,Wednesday,Thursday,Friday',
        start_time: '08:00',
        end_time: '18:00',
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRule) {
        await apiClient.patch(`/access-rules/${editingRule.id}`, formData);
        toast({
          title: t('policy_updated' as any),
          message: t('policy_updated_msg' as any).replace('{name}', formData.rule_name),
          variant: 'success'
        });
      } else {
        await apiClient.post('/access-rules', formData);
        toast({
          title: t('policy_committed' as any),
          message: t('policy_committed_msg' as any).replace('{name}', formData.rule_name),
          variant: 'success'
        });
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: t('policy_exception' as any),
        message: t('policy_exception_msg' as any),
        variant: 'error'
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title={t('access_policy_matrix' as any)}
        description={t('access_policy_description' as any)}
        portalName="HR"
      >
        <button 
          onClick={() => handleOpenModal()} 
          className="h-10 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-6 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center border-b-4 border-[#004AEB]"
        >
          <Plus size={14} className="mr-2" />
          {t('define_new_policy' as any)}
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <Card key={i} className="p-6 border-none shadow-sm rounded-2xl animate-pulse bg-white">
               <div className="flex items-center space-x-4 mb-4">
                  <Skeleton className="w-12 h-12 rounded-xl" />
                  <div className="space-y-2">
                     <Skeleton className="h-4 w-32" />
                     <Skeleton className="h-3 w-24" />
                  </div>
               </div>
               <div className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-full" />
               </div>
            </Card>
          ))
        ) : (
          rules
            .filter(rule => {
              if (user?.role === 'HR') {
                return !['ADMIN', 'SUPER_ADMIN'].includes(rule.role?.role_name?.toUpperCase() || '');
              }
              return true;
            })
            .map((rule) => (
            <Card key={rule.id} className="p-6 border-none shadow-sm flex flex-col justify-between group hover:shadow-md transition-all duration-300 rounded-2xl bg-white relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#4680FF] opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-blue-50 text-[#4680FF] rounded-xl group-hover:bg-[#4680FF] group-hover:text-white transition-all duration-300">
                    <Shield size={20} />
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[9px] font-black text-[#8C8C8C] uppercase tracking-widest mb-1">{t('role' as any)}</span>
                    <span className="text-[10px] font-bold text-[#262626] bg-[#F5F5F5] px-2 py-0.5 rounded-md">{rule.role?.role_name}</span>
                  </div>
                </div>

                <h3 className="text-sm font-black text-[#262626] mb-4 truncate" title={rule.rule_name}>{rule.rule_name}</h3>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#8C8C8C] font-bold uppercase tracking-wider flex items-center">
                      <MapPin size={12} className="mr-1.5 text-[#4680FF]" /> {t('zone' as any)}
                    </span>
                    <span className="text-[#262626] font-bold truncate max-w-[120px]">{rule.zone?.zone_name}</span>
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#8C8C8C] font-bold uppercase tracking-wider flex items-center">
                      <Calendar size={12} className="mr-1.5 text-emerald-500" /> {t('allowed_days' as any)}
                    </span>
                    <span className="text-[#262626] font-bold">{formatDays(rule.allowed_days)}</span>
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#8C8C8C] font-bold uppercase tracking-wider flex items-center">
                      <Clock size={12} className="mr-1.5 text-amber-500" /> {t('time_attendance' as any)}
                    </span>
                    <span className="text-[#262626] font-bold">
                      {rule.start_time.substring(0, 5)} - {rule.end_time.substring(0, 5)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#F5F5F5] flex items-center justify-end space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleOpenModal(rule)} 
                  className="text-[#4680FF] hover:bg-blue-50 font-black uppercase text-[8px] tracking-widest px-3 h-8 rounded-lg"
                >
                  {t('edit_policy' as any)}
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={async () => {
                    const isConfirmed = await confirm({
                      title: t('purge' as any),
                      message: t('purge_policy_confirm' as any).replace('{name}', rule.rule_name),
                      type: 'danger',
                      confirmText: t('purge' as any)
                    });
                    if (isConfirmed) {
                      try {
                        await apiClient.delete(`/access-rules/${rule.id}`);
                        fetchData();
                      } catch (e) {
                        console.error(e);
                      }
                    }
                  }}
                  className="text-red-400 hover:bg-red-50 hover:text-red-500 font-black uppercase text-[8px] tracking-widest px-3 h-8 rounded-lg"
                >
                  {t('purge' as any)}
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRule ? t('modify_security_policy' as any) : t('create_access_rule' as any)}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField label={t('rule_identifier' as any)}>
            <Input 
              value={formData.rule_name} 
              onChange={(e) => setFormData({...formData, rule_name: e.target.value})}
              placeholder={t('rule_identifier_placeholder' as any)}
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('target_role' as any)}>
                <Select value={formData.roleId} onChange={(e) => setFormData({...formData, roleId: e.target.value})} required>
                <option value="">{t('select_role' as any)}</option>
                {roles
                  .filter(r => {
                    if (user?.role === 'HR') {
                      return !['ADMIN', 'SUPER_ADMIN'].includes(r.role_name.toUpperCase());
                    }
                    return true;
                  })
                  .map(r => <option key={r.id} value={r.id}>{r.role_name}</option>)
                }
              </Select>
            </FormField>
            <FormField label={t('target_zone' as any)}>
              <Select value={formData.zoneId} onChange={(e) => setFormData({...formData, zoneId: e.target.value})} required>
                <option value="">{t('select_zone' as any)}</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField label={t('allowed_days' as any)}>
            <Input value={formData.allowed_days} onChange={(e) => setFormData({...formData, allowed_days: e.target.value})} placeholder={t('allowed_days_placeholder' as any)} required />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t('start_time' as any)}>
              <Input type="time" value={formData.start_time} onChange={(e) => setFormData({...formData, start_time: e.target.value})} required />
            </FormField>
            <FormField label={t('end_time' as any)}>
              <Input type="time" value={formData.end_time} onChange={(e) => setFormData({...formData, end_time: e.target.value})} required />
            </FormField>
          </div>
          <div className="pt-4">
            <Button type="submit" className="w-full bg-[#4680FF] font-bold font-sans uppercase tracking-widest text-[10px] h-12">
              {t('commit_policy_changes' as any)}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
