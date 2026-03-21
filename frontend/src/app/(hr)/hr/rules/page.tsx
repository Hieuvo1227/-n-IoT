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
    if (!days) return 'No days set';
    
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

    if (foundDays.length === 7) return 'Every day';
    if (foundDays.length === 5 && foundDays.includes('Mon') && foundDays.includes('Fri')) return 'Weekdays';
    if (foundDays.length === 2 && foundDays.includes('Sat') && foundDays.includes('Sun')) return 'Weekends';
    
    return foundDays.join(', ');
  };

  const fetchData = async () => {
    try {
      const [rulesRes, zonesRes, rolesRes] = await Promise.all([
        apiClient.get('/access-rules'),
        apiClient.get('/zones'),
        apiClient.get('/roles'),
      ]);
      setRules(rulesRes.data);
      setZones(zonesRes.data);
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
          title: 'Policy Updated',
          message: `The security parameters for "${formData.rule_name}" have been synchronized.`,
          variant: 'success'
        });
      } else {
        await apiClient.post('/access-rules', formData);
        toast({
          title: 'Policy Committed',
          message: `New security rule "${formData.rule_name}" is now active in the registry.`,
          variant: 'success'
        });
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: 'Policy Exception',
        message: 'Failed to commit security policy to the administrative registry.',
        variant: 'error'
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title={t('access_rules' as any) || "Access Policy Matrix"}
        description="Configure dynamic entry permissions. Define time-based authorization for specific zones."
        portalName="HR"
      >
        <button 
          onClick={() => handleOpenModal()} 
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center border-b-4 border-[#004AEB]"
        >
          <Plus size={16} className="mr-2" />
          Define New Policy
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-8">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <Card key={i} className="p-10 border-none shadow-xl shadow-gray-100 flex flex-col md:flex-row md:items-center justify-between rounded-[3rem]">
               <div className="flex items-center space-x-10">
                  <Skeleton className="w-20 h-20 rounded-[2.5rem]" />
                  <div className="space-y-4">
                     <Skeleton className="h-8 w-64" />
                     <Skeleton className="h-4 w-96" />
                  </div>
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
            <Card key={rule.id} className="p-10 border-none shadow-xl shadow-gray-100 flex flex-col md:flex-row md:items-center justify-between group hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 rounded-[3.5rem] bg-white relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b from-blue-500 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="flex items-center space-x-10">
                <div className="p-6 bg-blue-50 text-blue-600 rounded-[2.5rem] group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 shadow-sm">
                  <Shield size={32} />
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-black font-display text-gray-900 tracking-tight leading-none">{rule.rule_name}</h3>
                  <div className="flex flex-wrap gap-6 items-center">
                    <div className="flex items-center text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] bg-indigo-50 px-3 py-1 rounded-lg">
                      <Users size={12} className="mr-2" />
                      Role: <span className="text-gray-900 ml-1.5">{rule.role?.role_name}</span>
                    </div>
                    <div className="flex items-center text-[10px] font-bold text-rose-500 uppercase tracking-[0.2em] bg-rose-50 px-3 py-1 rounded-lg">
                      <MapPin size={12} className="mr-2" />
                      Zone: <span className="text-gray-900 ml-1.5">{rule.zone?.zone_name}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 md:mt-0 flex flex-col md:items-end space-y-6">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center px-4 py-2 bg-gray-50 rounded-2xl border border-gray-100 text-gray-700 text-xs font-bold font-sans uppercase tracking-wider">
                    <Calendar size={14} className="mr-3 text-emerald-500" />
                    {formatDays(rule.allowed_days)}
                  </div>
                  <div className="flex items-center px-4 py-2 bg-gray-50 rounded-2xl border border-gray-100 text-gray-700 text-xs font-bold font-sans uppercase tracking-wider">
                    <Clock size={14} className="mr-3 text-amber-500" />
                    {rule.start_time.substring(0, 5)} — {rule.end_time.substring(0, 5)}
                  </div>
                </div>
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleOpenModal(rule)} 
                    className="text-blue-600 hover:bg-blue-50 font-black font-display uppercase text-[9px] tracking-[0.2em] px-6 h-10 rounded-xl"
                  >
                    Edit Policy
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={async () => {
                      const isConfirmed = await confirm({
                        title: 'Irrevocable Deletion',
                        message: `Are you sure you want to purge the policy "${rule.rule_name}"? This action is immutable and will be logged in the security audit.`,
                        type: 'danger',
                        confirmText: 'Execute Purge'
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
                    className="text-red-400 hover:bg-red-50 hover:text-red-600 font-black font-display uppercase text-[9px] tracking-[0.2em] px-6 h-10 rounded-xl"
                  >
                    Purge
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRule ? 'Modify Security Policy' : 'Create Access Rule'}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField label="Rule Identifier">
            <Input 
              value={formData.rule_name} 
              onChange={(e) => setFormData({...formData, rule_name: e.target.value})}
              placeholder="e.g. IT Dept Night Shift"
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Target Role">
                <Select value={formData.roleId} onChange={(e) => setFormData({...formData, roleId: e.target.value})} required>
                <option value="">Select Role</option>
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
            <FormField label="Target Zone">
              <Select value={formData.zoneId} onChange={(e) => setFormData({...formData, zoneId: e.target.value})} required>
                <option value="">Select Zone</option>
                {zones.map(z => <option key={z.id} value={z.id}>{z.zone_name}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField label="Allowed Days (Comma separated)">
            <Input value={formData.allowed_days} onChange={(e) => setFormData({...formData, allowed_days: e.target.value})} placeholder="Mon,Tue,Wed..." required />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Start Time">
              <Input type="time" value={formData.start_time} onChange={(e) => setFormData({...formData, start_time: e.target.value})} required />
            </FormField>
            <FormField label="End Time">
              <Input type="time" value={formData.end_time} onChange={(e) => setFormData({...formData, end_time: e.target.value})} required />
            </FormField>
          </div>
          <div className="pt-4">
            <Button type="submit" className="w-full bg-blue-600 font-bold font-sans uppercase tracking-widest text-[10px] h-12">Commit Policy Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
