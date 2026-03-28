'use client';

import React, { useState, useEffect } from 'react';
import useSWR, { mutate } from 'swr';
import { Building2, Ghost, Layers, Search, Plus, Edit2, Trash2, ShieldAlert, X } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { Skeleton } from '@/components/shared/Skeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Textarea } from '@/components/shared/FormPrimitives';
import { Button } from '@/components/shared/Button';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useToast } from '@/components/shared/Toast';
import { getFriendlyErrorMessage } from '@/lib/error-handler';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useDebounce } from '@/hooks';
import { Pagination } from '@/components/shared/Pagination';

interface Department {
  id: string;
  name: string;
  description: string | null;
  users: any[];
}

const DepartmentCard = ({ dept, handleOpenModal, handleDelete, t }: {
  dept: any;
  handleOpenModal: (dept?: any) => void;
  handleDelete: (dept: any) => void;
  t: any;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <Card 
      key={dept.id} 
      className={`group hover:border-[#4680FF]/30 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 border border-[#E8E8E8] bg-transparent rounded-xl ${isExpanded ? 'p-8 col-span-1 sm:col-span-2 lg:col-span-2' : 'p-4'} cursor-default relative overflow-hidden`}
    >
      <div className="flex flex-col space-y-4">
        <div className="flex items-start justify-between">
          <div className={`${isExpanded ? 'w-14 h-14' : 'w-10 h-10'} bg-indigo-50/50 text-indigo-500 rounded-xl flex items-center justify-center group-hover:bg-[#4680FF] group-hover:text-white transition-all duration-300`}>
            <Building2 size={isExpanded ? 24 : 18} strokeWidth={1.5} />
          </div>
          <div className={`flex space-x-1 ${isExpanded ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
             <button 
               onClick={() => handleOpenModal(dept)}
               className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all rounded-lg"
             >
                <Edit2 size={14} />
             </button>
             <button 
               onClick={() => handleDelete(dept)}
               className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all rounded-lg"
             >
                <Trash2 size={14} />
             </button>
          </div>
        </div>
        
        <div className="space-y-1">
          <h3 className={`${isExpanded ? 'text-xl' : 'text-sm'} font-bold font-sans text-[#262626] italic tracking-tight group-hover:text-[#4680FF] transition-colors truncate`}>
            {dept.name}
          </h3>
          {isExpanded && (
            <p className="text-[11px] font-medium text-[#8C8C8C] line-clamp-3 leading-relaxed">
              {dept.description || t('no_desc_provided_dept' as any) || 'Không có mô tả'}
            </p>
          )}
        </div>

        <div className={`pt-3 border-t border-[#F8F9FA] flex items-center justify-between ${isExpanded ? '' : 'mt-auto'}`}>
           <div className="flex items-center space-x-2">
              <div className="px-2 py-0.5 bg-blue-50 text-[#4680FF] text-[8px] font-bold uppercase rounded-none">
                 {dept.users?.length || 0} {t('personnel_unit' as any) || 'Nhân sự'}
              </div>
           </div>
           <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[8px] font-black text-[#4680FF] uppercase tracking-widest hover:underline"
           >
              {isExpanded ? 'Thu gọn' : 'Xem thêm'}
           </button>
        </div>
      </div>
    </Card>
  );
};


const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function DepartmentManagementPage() {
  const { t, language } = useTranslation();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const { data: departments, error, isLoading } = useSWR<Department[]>('/departments', fetcher);

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 5;
  const debouncedSearch = useDebounce(searchQuery, 500);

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
      console.error('Department operation failed', err);
      const friendlyMsg = getFriendlyErrorMessage(err, language);
      toast({ 
        title: t('error' as any), 
        message: friendlyMsg, 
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
        console.error('Department deletion failed', err);
        const friendlyMsg = getFriendlyErrorMessage(err, language);
        toast({ 
          title: t('error' as any), 
          message: friendlyMsg, 
          variant: 'error' 
        });
      }
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const filteredDepartments = departments?.filter((dept: Department) => 
    dept.name.toLowerCase().includes(debouncedSearch.toLowerCase())
  ) || [];

  const totalPages = Math.ceil(filteredDepartments.length / PAGE_SIZE);
  const paginatedDepartments = filteredDepartments.slice(
    (currentPage - 1) * PAGE_SIZE, 
    currentPage * PAGE_SIZE
  );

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

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-white p-4 border border-[#F0F0F0]">
         <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
            <input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text" 
              placeholder={t('search_dept_placeholder' as any)} 
              className="w-full h-11 pl-11 pr-4 bg-[#F8F9FA] border-none rounded-none text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none transition-all placeholder:text-[#BFBFBF]"
            />
         </div>
         <button 
           onClick={() => setSearchQuery('')}
           className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-none flex items-center space-x-1"
         >
            <X size={12} />
            <span>{t('reset' as any)}</span>
         </button>
      </div>

      {isLoading ? (
        <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
      ) : !departments || filteredDepartments.length === 0 ? (
        <div className="py-24 bg-transparent border border-[#E8E8E8] rounded-xl flex flex-col items-center justify-center space-y-6 shadow-sm">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
            <Ghost size={40} strokeWidth={1.5} />
          </div>
          <div className="text-center space-y-2">
             <h3 className="text-sm font-black text-[#262626] uppercase tracking-widest">{t('no_dept_data' as any) || 'Không có Dữ liệu'}</h3>
             <p className="text-[11px] font-bold text-[#8C8C8C] max-w-sm mx-auto uppercase tracking-wider leading-relaxed">
                {t('no_dept_msg' as any) || 'Chưa có phòng ban nào được thiết lập. Vui lòng thêm phòng ban mới.'}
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
        <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {filteredDepartments.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((dept) => (
            <DepartmentCard 
              key={dept.id} 
              dept={dept} 
              handleOpenModal={handleOpenModal} 
              handleDelete={handleDelete} 
              t={t}
            />
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Pagination 
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>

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
