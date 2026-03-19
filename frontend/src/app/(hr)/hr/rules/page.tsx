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
        allowed_days: 'Mon,Tue,Wed,Thu,Fri',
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

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          Array(2).fill(0).map((_, i) => (
            <Card key={i} className="p-8 border-none shadow-xl shadow-gray-100 flex flex-col md:flex-row md:items-center justify-between rounded-[3rem]">
               <div className="flex items-center space-x-8">
                  <Skeleton className="w-16 h-16 rounded-[2rem]" />
                  <div className="space-y-3">
                     <Skeleton className="h-6 w-48" />
                     <Skeleton className="h-4 w-64" />
                  </div>
               </div>
            </Card>
          ))
        ) : (
          rules.map((rule) => (
            <Card key={rule.id} className="p-8 border-none shadow-xl shadow-gray-100 flex flex-col md:flex-row md:items-center justify-between group hover:bg-blue-50/50 transition-all rounded-[3rem]">
              <div className="flex items-center space-x-8">
                <div className="p-5 bg-white shadow-lg rounded-[2rem] text-blue-600">
                  <Shield size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-bold font-sans text-gray-900 tracking-tight">{rule.rule_name}</h3>
                  <div className="flex flex-wrap gap-4 mt-3">
                    <div className="flex items-center text-xs font-bold text-gray-400 uppercase tracking-widest">
                      <Users size={14} className="mr-2 text-indigo-500" />
                      Role: <span className="text-gray-900 ml-1">{rule.role?.role_name}</span>
                    </div>
                    <div className="flex items-center text-xs font-bold text-gray-400 uppercase tracking-widest">
                      <MapPin size={14} className="mr-2 text-red-500" />
                      In Zone: <span className="text-gray-900 ml-1">{rule.zone?.zone_name}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 md:mt-0 flex flex-col md:items-end space-y-4">
                <div className="flex items-center space-x-6 text-xs font-bold font-sans uppercase tracking-tight">
                  <div className="flex items-center bg-white px-3 py-1.5 rounded-full shadow-sm text-emerald-600">
                    <Calendar size={14} className="mr-2" />
                    {rule.allowed_days}
                  </div>
                  <div className="flex items-center bg-white px-3 py-1.5 rounded-full shadow-sm text-amber-600">
                    <Clock size={14} className="mr-2" />
                    {rule.start_time} - {rule.end_time}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm" onClick={() => handleOpenModal(rule)} className="text-blue-600 font-bold font-sans uppercase text-[10px] tracking-widest">Edit Policy</Button>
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
                    className="text-red-400 font-bold font-sans uppercase text-[10px] tracking-widest"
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
                {roles.map(r => <option key={r.id} value={r.id}>{r.role_name}</option>)}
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
