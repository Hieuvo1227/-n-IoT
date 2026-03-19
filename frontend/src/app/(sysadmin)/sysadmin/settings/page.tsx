'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { 
  Settings, 
  ShieldCheck, 
  Zap, 
  Database, 
  Lock, 
  Globe, 
  Save, 
  RotateCcw, 
  AlertTriangle,
  Radio,
  Clock,
  Trash2,
  Activity
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { FormField, Input } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';

interface SettingsData {
  qr_token_ttl: number;
  max_failed_attempts: number;
  system_maintenance_mode: boolean;
  mqtt_broadcast_topic: string;
}

export default function GlobalSettingsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [dbHealth, setDbHealth] = useState<any>(null);
  const { register, handleSubmit, reset, setValue, watch } = useForm<SettingsData>();
  
  const maintenanceMode = watch('system_maintenance_mode');

  const runDiagnostic = async () => {
    try {
      setChecking(true);
      const res = await apiClient.get('/settings/health');
      setDbHealth(res.data.databases);
    } catch (error) {
      console.error('Diagnostic failed', error);
    } finally {
      setChecking(false);
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/settings');
      reset(res.data);
      // Run initial diagnostic
      runDiagnostic();
    } catch (error) {
      console.error('Failed to fetch settings', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [reset]);

  const onSubmit = async (data: SettingsData) => {
    try {
      setSaving(true);
      await apiClient.patch('/settings', data);
      toast({
        title: 'Settings Synchronized',
        message: 'Global architectural parameters updated successfully.',
        variant: 'success'
      });
    } catch (error) {
      console.error('Update failed', error);
      toast({
        title: 'Sync Failure',
        message: 'Failed to update settings. Please check network connectivity.',
        variant: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeLogs = async () => {
    const isConfirmed = await confirm({
      title: 'Irreversible Data Purge',
      message: 'Are you absolutely sure? This will permanently delete all access logs older than 30 days from the event ledger.',
      type: 'danger',
      confirmText: 'Execute Purge'
    });

    if (isConfirmed) {
      try {
        // Placeholder for purge API
        toast({
          title: 'Purge Initialized',
          message: 'Audit log purge sequence started. System resources may be affected.',
          variant: 'info'
        });
      } catch (error) {
        console.error('Purge failed', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-10 animate-pulse">
        <div className="h-20 bg-gray-50 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-gray-50 rounded-3xl" />
          <div className="h-64 bg-gray-50 rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('settings' as any) || "Global Settings"}
        description="System Configuration - Adjust core architectural parameters and security policies."
        portalName="SYSADMIN"
      >
        <div className="flex items-center space-x-4">
           <button 
             onClick={() => fetchSettings()}
             className="h-12 w-12 flex items-center justify-center text-[#8C8C8C] hover:text-[#262626] bg-[#F8F9FA] border border-[#F0F0F0] rounded-none transition-all"
           >
             <RotateCcw size={20} />
           </button>
           <button 
             onClick={handleSubmit(onSubmit)}
             disabled={saving}
             className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2 border-b-4 border-[#004AEB]"
           >
             <Save size={16} />
             <span>{saving ? 'Saving...' : t('save_changes' as any)}</span>
           </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Security Parameters */}
        <div className="lg:col-span-2 space-y-8">
           <Card className="p-8 border-[#F0F0F0]">
              <div className="flex items-center space-x-3 mb-8 pb-6 border-b border-[#F8F9FA]">
                 <div className="w-10 h-10 bg-[#F0F4FF] rounded-xl flex items-center justify-center">
                    <Lock size={18} className="text-[#4680FF]" />
                 </div>
                 <div>
                    <h3 className="text-lg font-bold font-sans text-[#262626]">Security Parameters</h3>
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Auth & Encryption Policies</p>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <FormField 
                    label="Dynamic QR Token TTL (Seconds)" 
                    description="Time before the QR code rotates. Lower is more secure."
                 >
                    <div className="relative">
                       <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={14} />
                       <Input 
                          type="number" 
                          {...register('qr_token_ttl', { valueAsNumber: true })}
                          className="h-12 pl-11 bg-[#F8F9FA] border-none rounded-xl font-bold"
                       />
                    </div>
                 </FormField>

                 <FormField 
                    label="Max Failed Attempts" 
                    description="Number of failed entries before temporary lockout."
                 >
                    <div className="relative">
                       <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={14} />
                       <Input 
                          type="number" 
                          {...register('max_failed_attempts', { valueAsNumber: true })}
                          className="h-12 pl-11 bg-[#F8F9FA] border-none rounded-xl font-bold"
                       />
                    </div>
                 </FormField>
              </div>
           </Card>

            <Card className="p-8 border-[#F0F0F0]">
              <div className="flex items-center justify-between mb-8 pb-6 border-b border-[#F8F9FA]">
                 <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-[#F0F4FF] rounded-xl flex items-center justify-center">
                       <Database size={18} className="text-[#4680FF]" />
                    </div>
                    <div>
                       <h3 className="text-lg font-bold font-sans text-[#262626]">Database Connectivity</h3>
                       <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">PostgreSQL & MongoDB Nodes</p>
                    </div>
                 </div>
                 <button 
                   onClick={runDiagnostic}
                   disabled={checking}
                   className="h-10 px-6 bg-white border border-[#F0F0F0] hover:border-[#4680FF]/30 text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] rounded-xl transition-all flex items-center space-x-2"
                 >
                    <Activity size={14} className={checking ? 'animate-spin' : ''} />
                    <span>{checking ? 'Auditing...' : 'Run Connection Audit'}</span>
                 </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Postgres Status */}
                 <div className="p-5 bg-[#F8F9FA] rounded-[2rem] border border-[#F0F0F0] flex flex-col justify-between">
                    <div className="flex items-start justify-between mb-4">
                       <div className="space-y-1">
                          <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-tight">Primary Core DB</p>
                          <h4 className="text-sm font-bold font-sans text-[#262626] uppercase italic">PostgreSQL Master</h4>
                       </div>
                       <div className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-[0.2em] ${dbHealth?.postgres?.status === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                          {dbHealth?.postgres?.status === 'up' ? 'Secure Link' : 'Link Broken'}
                       </div>
                    </div>
                    <div className="flex items-center justify-between">
                       <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${dbHealth?.postgres?.status === 'up' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500 animate-pulse'}`} />
                          <span className="text-[10px] font-bold text-[#8C8C8C] uppercase">{dbHealth?.postgres?.latency || 0}ms Response</span>
                       </div>
                       <Globe size={14} className="text-[#D1D1D1]" />
                    </div>
                 </div>

                 {/* Mongo Status */}
                 <div className="p-5 bg-[#F8F9FA] rounded-[2rem] border border-[#F0F0F0] flex flex-col justify-between">
                    <div className="flex items-start justify-between mb-4">
                       <div className="space-y-1">
                          <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-tight">IoT Event Ledger</p>
                          <h4 className="text-sm font-bold font-sans text-[#262626] uppercase italic">MongoDB Cluster</h4>
                       </div>
                       <div className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-[0.2em] ${dbHealth?.mongodb?.status === 'up' ? 'bg-[#F0F4FF] text-[#4680FF]' : 'bg-red-50 text-red-600'}`}>
                          {dbHealth?.mongodb?.status === 'up' ? 'Sync Active' : 'Desynchronized'}
                       </div>
                    </div>
                    <div className="flex items-center justify-between">
                       <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${dbHealth?.mongodb?.status === 'up' ? 'bg-[#4680FF] shadow-[0_0_8px_rgba(70,128,255,0.5)]' : 'bg-red-500 animate-pulse'}`} />
                          <span className="text-[10px] font-bold text-[#8C8C8C] uppercase">{dbHealth?.mongodb?.latency || 0}ms Response</span>
                       </div>
                       <Zap size={14} className="text-[#D1D1D1]" />
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="p-8 border-[#F0F0F0]">
              <div className="flex items-center space-x-3 mb-8 pb-6 border-b border-[#F8F9FA]">
                 <div className="w-10 h-10 bg-[#F0F4FF] rounded-xl flex items-center justify-center">
                    <Globe size={18} className="text-[#4680FF]" />
                 </div>
                 <div>
                    <h3 className="text-lg font-bold font-sans text-[#262626]">IoT Infrastructure</h3>
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">MQTT & Network Protocol</p>
                 </div>
              </div>

              <FormField 
                label="Global Broadcast Topic" 
                description="The MQTT topic nodes listen to for emergency commands."
              >
                 <div className="relative">
                    <Radio className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={14} />
                    <Input 
                       {...register('mqtt_broadcast_topic')}
                       className="h-12 pl-11 bg-[#F8F9FA] border-none rounded-xl font-bold"
                    />
                 </div>
              </FormField>
           </Card>
        </div>

        {/* Action Panel / Danger Zone */}
        <div className="space-y-8">
           <Card className="p-8 border-[#F0F0F0] overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4">
                 <Zap size={40} className={`opacity-5 ${maintenanceMode ? 'text-red-500' : 'text-[#4680FF]'}`} />
              </div>

              <div className="space-y-6">
                 <div>
                    <h3 className="text-lg font-bold font-sans text-[#262626]">System Status</h3>
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Maintenance Control</p>
                 </div>

                 <div className="flex items-center justify-between p-4 bg-[#F8F9FA] rounded-2xl border border-[#F0F0F0]">
                    <div className="space-y-1">
                       <p className="text-xs font-bold font-sans text-[#262626]">Maintenance Mode</p>
                       <p className="text-[10px] text-[#8C8C8C] font-medium">Disable all access for non-admins.</p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setValue('system_maintenance_mode', !maintenanceMode)}
                      className={`w-12 h-6 rounded-full transition-all relative ${maintenanceMode ? 'bg-red-500' : 'bg-[#E0E0E0]'}`}
                    >
                       <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${maintenanceMode ? 'left-7' : 'left-1'}`} />
                    </button>
                 </div>

                 <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start space-x-3">
                    <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0" />
                    <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase">
                       Warning: Maintenance mode will immediately terminate all active sessions and block dynamic QR generation.
                    </p>
                 </div>
              </div>
           </Card>

           <Card className="p-8 border-red-50 bg-red-50/10">
              <div className="space-y-6">
                 <div>
                    <h3 className="text-lg font-bold font-sans text-red-600">Danger Zone</h3>
                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Irreversible Actions</p>
                 </div>

                 <button 
                   onClick={handlePurgeLogs}
                   className="w-full h-12 border-2 border-dashed border-red-200 hover:border-red-500 hover:bg-white text-red-500 font-bold font-sans uppercase text-[10px] tracking-widest rounded-xl transition-all flex items-center justify-center space-x-2"
                 >
                    <Trash2 size={16} />
                    <span>Purge Access Logs</span>
                 </button>

                 <p className="text-[10px] font-bold text-gray-400 text-center uppercase tracking-tight">
                    Last maintenance: March 17, 2026
                 </p>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
