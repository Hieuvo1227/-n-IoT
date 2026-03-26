'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { Users, ShieldCheck, BadgeCheck, UserPlus, Trash2, Mail, Shield, Check, X, ShieldAlert, Search } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/shared/Button';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks';

interface Role {
  id: number;
  role_name: string;
}

interface User {
  id: string;
  full_name: string;
  email: string;
  employee_code: string | null;
  status: string;
  role: Role;
  dept?: { id: string; name: string };
  department: string | null;
}

interface Department {
  id: string;
  name: string;
}

export default function PersonnelManagementPage() {
  const { user: currentUser } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [personnel, setPersonnel] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Form State
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    roleId: '',
    employee_code: '',
    deptId: '',
  });

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const debouncedSearch = useDebounce(searchQuery, 500);

  const fetchStaticData = async () => {
    try {
      const [rolesRes, deptsRes] = await Promise.all([
        apiClient.get('/roles'),
        apiClient.get('/departments'),
      ]);
      setRoles(rolesRes.data.filter((r: Role) => ['HR', 'SECURITY'].includes(r.role_name)));
      setDepartments(deptsRes.data);
    } catch (error) {
       console.error('Failed to fetch static data', error);
    }
  };

  const fetchPersonnel = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '10');
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (roleFilter !== 'ALL') params.append('role', roleFilter);
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      
      const res = await apiClient.get(`/users/admins?${params.toString()}`);
      setPersonnel(res.data.data);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.total);
    } catch (error) {
      console.error('Failed to fetch personnel data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaticData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    fetchPersonnel();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, currentPage, roleFilter, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitLoading(true);
      await apiClient.post('/users/admins', {
        ...formData,
        roleId: Number(formData.roleId),
      });
      setIsModalOpen(false);
      setFormData({
        full_name: '',
        email: '',
        password: '',
        roleId: '',
        employee_code: '',
        deptId: '',
      });
      toast({
        title: t('success' as any),
        message: t('success' as any),
        variant: 'success'
      });
      fetchPersonnel();
    } catch (error) {
      console.error('Provisioning failed', error);
      toast({
        title: t('error' as any),
        message: t('error' as any),
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: t('deletion_confirmed' as any),
      message: t('deletion_msg' as any).replace('{{name}}', personnel.find(p => p.id === id)?.full_name || ''),
      type: 'danger',
      confirmText: t('delete_now' as any)
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/users/${id}`);
        toast({
          title: t('success' as any),
          message: t('success' as any),
          variant: 'success'
        });
        fetchPersonnel();
      } catch (error) {
        console.error('Deletion failed', error);
        toast({
          title: t('error' as any),
          message: t('error' as any),
          variant: 'error'
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('personnel_management' as any)}
        description={t('high_priv_desc' as any)}
        portalName={t('portal_env' as any)}
      >
        <button 
          onClick={() => setIsModalOpen(true)}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-3 border-b-4 border-[#004AEB]"
        >
          <UserPlus size={16} />
          <span>{t('provision_manager' as any)}</span>
        </button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-[#F0F0F0] flex flex-col lg:flex-row lg:items-center gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
          <input 
            type="text" 
            placeholder={t('search_personnel_placeholder' as any)} 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F8F9FA] border-none rounded-2xl pl-12 pr-6 py-3 text-[11px] font-bold tracking-widest uppercase outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]" 
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-xl border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">{t('role' as any)}:</span>
            <select 
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">{t('all_roles' as any)}</option>
              <option value="SUPER_ADMIN">{t('super_admin_role' as any)}</option>
              <option value="HR">{t('hr_role' as any)}</option>
              <option value="SECURITY">{t('security_role' as any)}</option>
            </select>
          </div>
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-xl border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">{t('status_header' as any)}:</span>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">{t('all_statuses' as any)}</option>
              <option value="ACTIVE">{t('active' as any)}</option>
              <option value="SUSPENDED">{t('denied' as any)}</option>
            </select>
          </div>
          <button 
            onClick={() => {setSearchQuery(''); setRoleFilter('ALL'); setStatusFilter('ALL');}}
            className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-xl flex items-center space-x-1"
          >
            <X size={12} />
            <span>{t('reset' as any)}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
         <Card className="overflow-hidden p-0 border-[#F0F0F0]">
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">{t('administrator_header' as any)}</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">{t('access_role_header' as any)}</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">{t('status_header' as any)}</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em] text-center">{t('actions' as any)}</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F9FA]">
                     {loading ? (
                       Array(4).fill(0).map((_, i) => (
                         <tr key={i} className="animate-pulse">
                           <td colSpan={4} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded w-full" /></td>
                         </tr>
                       ))
                     ) : personnel.length === 0 ? (
                       <tr>
                         <td colSpan={4} className="px-6 py-20 text-center">
                            <div className="flex flex-col items-center space-y-3">
                               <div className="w-12 h-12 bg-[#F8F9FA] rounded-xl flex items-center justify-center text-[#BFBFBF]">
                                  <Users size={24} />
                                </div>
                               <p className="text-sm font-bold text-[#8C8C8C]">{t('no_personnel_found' as any)}</p>
                            </div>
                         </td>
                       </tr>
                     ) : personnel.map((user) => (
                        <tr key={user.id} className="hover:bg-[#F8F9FA]/50 transition-colors group">
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-3">
                                 <div className="w-10 h-10 bg-white border border-[#F0F0F0] rounded-full flex items-center justify-center shadow-sm">
                                    <span className="text-xs font-bold font-sans text-[#4680FF]">{user.full_name.charAt(0)}</span>
                                 </div>
                                 <div className="flex flex-col">
                                    <span className="text-sm font-bold text-[#262626]">{user.full_name}</span>
                                    <span className="text-[10px] font-medium text-[#8C8C8C]">{user.email}</span>
                                 </div>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-2">
                                 <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${user.role?.role_name === 'SUPER_ADMIN' ? 'bg-purple-50 text-purple-500' : 'bg-[#F0F4FF] text-[#4680FF]'}`}>
                                    <Shield size={14} />
                                 </div>
                                 <span className="text-xs font-bold font-sans uppercase tracking-widest">{user.role?.role_name}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-2">
                                 <div className={`w-1.5 h-1.5 rounded-full ${user.status === 'ACTIVE' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500'}`} />
                                 <span className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-tight">{user.status === 'ACTIVE' ? t('active' as any) : t('denied' as any)}</span>
                              </div>
                           </td>
                           <td className="px-6 py-5 text-center">
                               {(user.role?.role_name !== 'SUPER_ADMIN' || (currentUser?.email === 'admin@example.com' && user.email !== 'admin@example.com')) && (
                                 <button 
                                   onClick={() => handleDelete(user.id)}
                                   className="p-2 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                 >
                                    <Trash2 size={16} />
                                 </button>
                               )}
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
               <div className="px-6 py-4 bg-[#F8F9FA] border-t border-[#F0F0F0] flex items-center justify-between">
                  <div className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">
                    {t('show_admins_stat' as any).replace('{{count}}', personnel.length.toString()).replace('{{total}}', totalItems.toString())}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      variant="secondary"
                      className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0]"
                    >
                      {t('prev' as any)}
                    </Button>
                    
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                        <button
                          key={p}
                          onClick={() => setCurrentPage(p)}
                          className={`w-8 h-8 rounded-lg text-[10px] font-bold transition-all ${
                            currentPage === p 
                              ? 'bg-[#4680FF] text-white shadow-md shadow-[#4680FF]/20' 
                              : 'text-[#8C8C8C] hover:bg-white hover:text-[#4680FF]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>

                    <Button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      variant="secondary"
                      className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0]"
                    >
                      {t('next' as any)}
                    </Button>
                  </div>
               </div>
            )}
         </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t('provision_admin_modal' as any)}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <FormField label={t('full_name_label' as any)} required>
              <Input 
                value={formData.full_name}
                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                placeholder={t('full_name_placeholder' as any)}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              />
            </FormField>
            
            <div className="grid grid-cols-2 gap-4">
               <FormField label={t('email' as any)} required>
                  <Input 
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@sams.com"
                    required
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
                  />
               </FormField>
               <FormField label={t('employee_code_label' as any)}>
                  <Input 
                    value={formData.employee_code}
                    onChange={(e) => setFormData({...formData, employee_code: e.target.value})}
                    placeholder="VD: AD001"
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold uppercase"
                  />
               </FormField>
            </div>

            <FormField label={t('system_password_label' as any)} required>
              <Input 
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                placeholder="••••••••"
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              />
            </FormField>

            <FormField label={t('privileged_role_label' as any)} required>
              <Select 
                value={formData.roleId}
                onChange={(e) => setFormData({...formData, roleId: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">{t('select_role_placeholder' as any)}</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.role_name}</option>)}
              </Select>
            </FormField>

            <FormField label={t('structural_dept_label' as any)} required>
              <Select 
                value={formData.deptId}
                onChange={(e) => setFormData({...formData, deptId: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold uppercase text-[10px] tracking-widest"
              >
                <option value="">{t('assign_dept_placeholder' as any)}</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </FormField>
          </div>

          <div className="pt-4">
             <Button
                type="submit"
                className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-xl shadow-lg shadow-[#4680FF]/15 transition-all"
                isLoading={submitLoading}
             >
                {t('provision_manager' as any)}
             </Button>
          </div>
        </form>
      </Modal>

      <div className="flex items-center space-x-3 bg-white p-4 rounded-2xl border border-[#F0F0F0]">
         <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
            <ShieldAlert size={18} className="text-amber-500" />
         </div>
         <div>
            <p className="text-xs font-bold font-sans text-[#262626]">{t('audit_policy_reminder' as any)}</p>
            <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight">{t('audit_policy_msg' as any)}</p>
         </div>
      </div>
    </div>
  );
}
