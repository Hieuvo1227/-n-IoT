'use client';

import React, { useState } from 'react';
import useSWR, { mutate } from 'swr';
import { Building2, FolderOpen, Layers, Search, Plus, Edit2, Trash2, ShieldAlert } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Skeleton } from '@/components/shared/Skeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Textarea } from '@/components/shared/FormPrimitives';
import { Button } from '@/components/shared/Button';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useToast } from '@/components/shared/Toast';
import { useConfirm } from '@/components/shared/ConfirmContext';

interface Department {
  id: string;
  name: string;
  description: string | null;
  users: any[];
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function DepartmentManagementPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const { data: departments, error, isLoading } = useSWR<Department[]>('/departments', fetcher);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenModal = (dept?: Department) => {
    if (dept) {
      setEditingDept(dept);
      setFormData({ name: dept.name, description: dept.description || '' });
    } else {
      setEditingDept(null);
      setFormData({ name: '', description: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingDept) {
        await apiClient.patch(`/departments/${editingDept.id}`, formData);
        toast({ 
          title: t('success' as any), 
          message: t('success' as any), 
          variant: 'success' 
        });
      } else {
        await apiClient.post('/departments', formData);
        toast({ 
          title: t('success' as any), 
          message: t('success' as any), 
          variant: 'success' 
        });
      }
      mutate('/departments');
      setIsModalOpen(false);
    } catch (err: any) {
      toast({ 
        title: t('error' as any), 
        message: err.response?.data?.message || t('error' as any), 
        variant: 'error' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (dept: Department) => {
    const isConfirmed = await confirm({
      title: t('deletion_confirmed' as any),
      message: t('deletion_msg' as any).replace('{{name}}', dept.name),
      type: 'danger',
      confirmText: t('delete_now' as any)
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/departments/${dept.id}`);
        toast({ 
          title: t('dept_removed' as any), 
          message: t('dept_removed_msg' as any).replace('{{name}}', dept.name), 
          variant: 'success' 
        });
        mutate('/departments');
      } catch (err: any) {
        toast({ 
          title: t('error' as any), 
          message: err.response?.data?.message || t('error' as any), 
          variant: 'error' 
        });
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader 
        title={t('dept_management' as any)}
        description={t('dept_description' as any)}
      >
        <button 
          onClick={() => handleOpenModal()}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2"
        >
          <Plus size={16} />
          <span>{t('add_department' as any)}</span>
        </button>
      </PageHeader>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => (
            <Card key={i} className="p-8 border-[#F0F0F0] space-y-4">
              <Skeleton className="w-12 h-12 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            </Card>
          ))}
        </div>
      ) : !departments || departments.length === 0 ? (
        <div className="py-32 bg-white border border-[#F0F0F0] rounded-none flex flex-col items-center justify-center space-y-6 shadow-sm">
          <div className="w-20 h-20 bg-[#F8F9FA] rounded-full flex items-center justify-center text-[#BFBFBF]">
            <FolderOpen size={40} />
          </div>
          <div className="center space-y-2">
             <h3 className="text-lg font-bold text-[#262626] text-center">{t('no_dept_data' as any)}</h3>
             <p className="text-sm font-bold text-[#8C8C8C] max-w-md mx-auto text-center">
                {t('no_dept_msg' as any)}
             </p>
             <div className="flex justify-center">
               <button 
                 onClick={() => handleOpenModal()}
                 className="mt-4 px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-[#4680FF] hover:underline"
               >
                  {t('add_now' as any)}
               </button>
             </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <Card 
              key={dept.id} 
              className="group hover:border-[#4680FF]/30 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 border-[#F0F0F0] p-8 cursor-default"
            >
              <div className="flex flex-col space-y-6">
                <div className="flex items-start justify-between">
                  <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center group-hover:bg-[#4680FF] group-hover:text-white transition-all duration-300">
                    <Building2 size={28} />
                  </div>
                  <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <button 
                       onClick={() => handleOpenModal(dept)}
                       className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all rounded-lg"
                     >
                        <Edit2 size={16} />
                     </button>
                     <button 
                       onClick={() => handleDelete(dept)}
                       className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all rounded-lg"
                     >
                        <Trash2 size={16} />
                     </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-xl font-bold font-sans text-[#262626] italic tracking-tight group-hover:text-[#4680FF] transition-colors">
                    {dept.name}
                  </h3>
                  <p className="text-[11px] font-medium text-[#8C8C8C] line-clamp-2 min-h-[32px]">
                    {dept.description || t('no_desc_provided_dept' as any)}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F8F9FA] flex items-center justify-between">
                   <div className="flex items-center space-x-2">
                      <div className="px-2 py-0.5 bg-blue-50 text-[#4680FF] text-[9px] font-bold uppercase rounded-none">
                         {dept.users?.length || 0} {t('personnel_unit' as any)}
                      </div>
                   </div>
                   <span className="text-[8px] font-bold text-[#BFBFBF] uppercase tracking-widest">
                      ID: {dept.id.slice(0, 8)}
                   </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDept ? t('update_dept' as any) : t('create_dept' as any)}
      >
        <form onSubmit={handleSubmit} className="space-y-6 p-4">
          <div className="space-y-4">
            <FormField label={t('department_name' as any)}>
              <Input 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder={t('department_name_placeholder' as any)}
                required
                className="h-12 font-bold bg-[#F8F9FA] border-none rounded-none px-4"
              />
            </FormField>
            <FormField label={t('structure_description' as any)}>
              <Textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder={t('structure_desc_placeholder' as any)}
                rows={4}
                className="bg-[#F8F9FA] border-none rounded-none px-4 py-3 font-medium text-sm"
              />
            </FormField>
          </div>
          
          <div className="flex space-x-3 pt-2">
            <button 
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 h-12 bg-gray-50 border border-gray-100 text-gray-400 font-bold font-sans uppercase text-[10px] tracking-widest rounded-none hover:bg-gray-100 transition-all"
            >
              {t('cancel' as any)}
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="flex-2 px-8 h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-none shadow-lg shadow-[#4680FF]/10 transition-all disabled:opacity-50"
            >
              {isSubmitting ? t('processing' as any) : (editingDept ? t('save_changes_btn' as any) : t('confirm_create' as any))}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
