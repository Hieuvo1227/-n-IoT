"use client";

import React, { useState } from 'react';
import useSWR from 'swr';
import { ShieldCheck, Plus, Search, Layers, Clock, MapPin, Trash2, Edit3, Loader2, RefreshCw } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { FormField, Input } from '@/components/shared/FormPrimitives';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRProfilesPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const { data: profiles, error, isLoading, mutate } = useSWR('/access-profiles', fetcher);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProfile, setEditingProfile] = useState<any>(null);
  
  const [form, setForm] = useState({
    name: '',
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingProfile) {
        await apiClient.patch(`/access-profiles/${editingProfile.id}`, form);
        toast({ title: t('success_update'), message: `${t('save_changes')} ${form.name}.`, variant: 'success' });
      } else {
        await apiClient.post('/access-profiles', form);
        toast({ title: t('success_init'), message: `${t('new_template')} ${form.name} ${t('ready_to_use') || 'ready'}.`, variant: 'success' });
      }
      mutate();
      setIsModalOpen(false);
      setForm({ name: '', description: '' });
      setEditingProfile(null);
    } catch (e: any) {
      toast({ title: t('exec_error'), message: e?.response?.data?.message || t('error'), variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('delete_profile_confirm'))) return;
    try {
      await apiClient.delete(`/access-profiles/${id}`);
      toast({ title: t('deleted'), message: t('success'), variant: 'success' });
      mutate();
    } catch (e: any) {
      toast({ title: t('system_error'), message: t('error'), variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('access_profiles_title')}
        description={t('access_profiles_desc')}
        portalName="HR"
      >
        <button 
          onClick={() => { setEditingProfile(null); setForm({ name: '', description: '' }); setIsModalOpen(true); }}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2 border-b-4 border-[#004AEB]"
        >
          <Plus size={16} />
          <span>{t('new_template')}</span>
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          [...Array(3)].map((_, i) => <Card key={i} className="h-48 animate-pulse bg-gray-50"><div /></Card>)
        ) : (
          profiles?.map((profile: any) => (
            <Card key={profile.id} className="p-0 border-none shadow-sm overflow-hidden group hover:ring-2 hover:ring-[#4680FF]/20 transition-all">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 bg-blue-50 text-[#4680FF] rounded-xl flex items-center justify-center">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => { setEditingProfile(profile); setForm({ name: profile.name, description: profile.description || '' }); setIsModalOpen(true); }}
                      className="p-2 text-[#8C8C8C] hover:text-[#4680FF] transition-colors"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(profile.id)}
                      className="p-2 text-[#8C8C8C] hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-[#262626] font-sans truncate">{profile.name}</h3>
                  <p className="text-xs text-[#8C8C8C] line-clamp-2 mt-1 min-h-[32px]">{profile.description || t('no_description_provided')}</p>
                </div>

                <div className="pt-4 border-t border-[#F8F9FA] flex items-center justify-between">
                   <div className="flex items-center space-x-2">
                      <Layers size={14} className="text-[#BFBFBF]" />
                      <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{profile.accessRules?.length || 0} {t('rules_active')}</span>
                   </div>
                   <div className="flex items-center space-x-2">
                       <Clock size={14} className="text-[#BFBFBF]" />
                       <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('full_time_enabled')}</span>
                   </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingProfile ? t('edit_access_profile') : t('create_access_profile')}
      >
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
           <FormField label={t('template_name')} required>
              <Input 
                value={form.name}
                onChange={(e) => setForm({...form, name: e.target.value})}
                placeholder={t('template_name_placeholder')}
                required
                className="h-12 border-[#F0F0F0] font-bold text-sm"
              />
           </FormField>
           <FormField label={t('description_label')}>
              <textarea 
                value={form.description}
                onChange={(e) => setForm({...form, description: e.target.value})}
                placeholder={t('description_placeholder')}
                className="w-full p-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-xl text-sm min-h-[100px] outline-none focus:border-[#4680FF] transition-all"
              />
           </FormField>
           <div className="flex space-x-3 pt-4">
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="flex-1 h-12 border border-[#F0F0F0] text-[10px] font-bold uppercase tracking-widest text-[#8C8C8C] hover:text-[#262626] transition-all"
              >
                {t('cancel')}
              </button>
              <button 
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-12 bg-[#4680FF] text-white font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20 hover:bg-[#004AEB] transition-all flex items-center justify-center space-x-2"
              >
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                <span>{isSubmitting ? t('processing') : (editingProfile ? t('save_changes_btn') : t('create_template_btn'))}</span>
              </button>
           </div>
        </form>
      </Modal>
    </div>
  );
}
