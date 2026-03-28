'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/modules/auth/AuthContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { Users, ShieldCheck, BadgeCheck, UserPlus, Trash2, Mail, Shield, Check, X, ShieldAlert, Search, Ghost } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/shared/Button';
import { FormField, Input, Select, PasswordInput } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { PageHeader } from '@/components/shared/PageHeader';
import { getFriendlyErrorMessage } from '@/lib/error-handler';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks';
import { Pagination } from '@/components/shared/Pagination';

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
  roles: Role[];
  dept?: { id: string; name: string };
  department: string | null;
}

interface AccessProfile {
  id: string;
  name: string;
}

export default function PersonnelManagementPage() {
  const { user: currentUser } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [personnel, setPersonnel] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [accessProfiles, setAccessProfiles] = useState<AccessProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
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
    roleIds: [] as number[],
    employee_code: '',
    deptId: '',
    id_card_number: '',
    rfid_uid: '',
    access_profile_id: '',
  });

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const debouncedSearch = useDebounce(searchQuery, 500);

  const fetchStaticData = async () => {
    try {
      const [rolesRes, deptsRes, profilesRes] = await Promise.all([
        apiClient.get('/roles'),
        apiClient.get('/departments'),
        apiClient.get('/access-profiles'),
      ]);
      const allowedRoles = currentUser?.roles?.includes('SUPER_ADMIN') 
        ? ['SUPER_ADMIN', 'HR', 'SECURITY'] 
        : ['HR', 'SECURITY'];
      setRoles(rolesRes.data.filter((r: Role) => allowedRoles.includes(r.role_name)));
      setDepartments(deptsRes.data);
      setAccessProfiles(profilesRes.data);
    } catch (error) {
       console.error('Failed to fetch static data', error);
    }
  };

  const fetchPersonnel = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '5');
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
      const payload = {
        ...formData,
        roleIds: formData.roleIds.map(Number),
      };

      if (isEditMode && selectedUser) {
        // Remove password if not changed
        if (!payload.password) delete (payload as any).password;
        await apiClient.patch(`/users/${selectedUser.id}`, payload);
      } else {
        await apiClient.post('/users/admins', payload);
      }
      setIsModalOpen(false);
      resetForm();
      toast({
        title: t('success' as any),
        message: t('success' as any),
        variant: 'success'
      });
      fetchPersonnel();
    } catch (error) {
      console.error('Provisioning failed', error);
      const friendlyMsg = getFriendlyErrorMessage(error, language);
      toast({
        title: t('error' as any),
        message: friendlyMsg,
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      password: '',
      roleIds: [],
      employee_code: '',
      deptId: '',
      id_card_number: '',
      rfid_uid: '',
      access_profile_id: '',
    });
    setIsEditMode(false);
    setSelectedUser(null);
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setIsEditMode(true);
    setFormData({
      full_name: user.full_name,
      email: user.email,
      password: '', // Password is optional during edit
      roleIds: user.roles?.map(r => r.id) || [],
      employee_code: user.employee_code || '',
      deptId: (user as any).deptId || user.dept?.id || '',
      id_card_number: (user as any).id_card_number || '',
      rfid_uid: (user as any).rfid_uid || '',
      access_profile_id: (user as any).access_profile_id || '',
    });
    setIsModalOpen(true);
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
        const friendlyMsg = getFriendlyErrorMessage(error, language);
        toast({
          title: t('error' as any),
          message: friendlyMsg,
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
          onClick={() => { resetForm(); setIsModalOpen(true); }}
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
         <Card className="overflow-hidden p-0 border border-[#E8E8E8] bg-transparent rounded-xl shadow-sm">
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
                        Array(5).fill(0).map((_, i) => (
                          <tr key={i} className="animate-pulse">
                            <td colSpan={4} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded w-full" /></td>
                          </tr>
                        ))
                      ) : personnel.length === 0 ? (
                       <tr>
                         <td colSpan={4} className="px-6 py-24 text-center">
                            <div className="flex flex-col items-center justify-center space-y-6">
                               <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                  <Ghost size={40} strokeWidth={1.5} />
                               </div>
                               <div className="text-center space-y-2">
                                  <p className="text-sm font-black text-[#262626] uppercase tracking-widest">Không có Dữ liệu</p>
                                  <p className="text-[11px] font-bold text-[#8C8C8C] max-w-sm mx-auto uppercase tracking-wider leading-relaxed">{t('no_personnel_found' as any)}</p>
                               </div>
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
                               <div className="flex flex-wrap gap-2">
                                  {user.roles?.map(role => (
                                    <div key={role.id} className="flex items-center space-x-2 bg-[#F0F4FF] text-[#4680FF] px-2 py-1 rounded-lg border border-[#4680FF]/10">
                                       <Shield size={12} />
                                       <span className="text-[10px] font-bold font-sans uppercase tracking-widest">{role.role_name}</span>
                                    </div>
                                  ))}
                               </div>
                            </td>
                           <td className="px-6 py-5">
                              <div className="flex items-center space-x-2">
                                 <div className={`w-1.5 h-1.5 rounded-full ${user.status === 'ACTIVE' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500'}`} />
                                 <span className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-tight">{user.status === 'ACTIVE' ? t('active' as any) : t('denied' as any)}</span>
                              </div>
                           </td>
                            <td className="px-6 py-5 text-center">
                               <div className="flex items-center justify-center space-x-1">
                                 <button 
                                   onClick={() => handleEdit(user)}
                                   className="p-2 text-[#BFBFBF] hover:text-[#4680FF] hover:bg-[#F0F4FF] rounded-lg transition-all"
                                 >
                                    <BadgeCheck size={16} />
                                 </button>
                                 {(user.roles?.every(r => r.role_name !== 'SUPER_ADMIN') || (currentUser?.roles?.includes('SUPER_ADMIN') && user.email !== 'admin@example.com')) && (
                                   <button 
                                     onClick={() => handleDelete(user.id)}
                                     className="p-2 text-[#BFBFBF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                   >
                                      <Trash2 size={16} />
                                   </button>
                                 )}
                               </div>
                            </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>

            {!loading && totalPages > 1 && (
               <div className="px-6 py-6 bg-[#F8F9FA] border-t border-[#F0F0F0]">
                 <Pagination 
                   currentPage={currentPage}
                   totalPages={totalPages}
                   onPageChange={setCurrentPage}
                   totalItems={totalItems}
                   itemsPerPage={5}
                 />
               </div>
            )}
         </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={isEditMode ? t('edit_personnel' as any) : t('provision_admin_modal' as any)}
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

            <div className="grid grid-cols-2 gap-4">
               <FormField label={t('id_card_number_label' as any) || "Số CMND/CCCD"}>
                  <Input 
                    value={formData.id_card_number}
                    onChange={(e) => setFormData({...formData, id_card_number: e.target.value})}
                    placeholder="VD: 012345678901"
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
                  />
               </FormField>
               <FormField label={t('rfid_uid_label' as any) || "Mã thẻ RFID"}>
                  <Input 
                    value={formData.rfid_uid}
                    onChange={(e) => setFormData({...formData, rfid_uid: e.target.value})}
                    placeholder="VD: 69GH304"
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold uppercase"
                  />
               </FormField>
            </div>

            <FormField label={t('system_password_label' as any)} required={!isEditMode}>
               <PasswordInput 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                onGenerate={() => {
                   const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
                   const randomPwd = Array.from({ length: 12 }, () => charset[Math.floor(Math.random() * charset.length)]).join('');
                   setFormData({ ...formData, password: randomPwd });
                   toast({ title: t('success' as any), message: 'Mật khẩu ngẫu nhiên đã được thiết lập', variant: 'success' });
                }}
                placeholder={isEditMode ? "Để trống nếu không thay đổi" : "••••••••"}
                required={!isEditMode}
              />
            </FormField>

            <FormField label={t('privileged_role_label' as any)} required>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {roles.map(r => (
                  <label key={r.id} className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${formData.roleIds.includes(r.id) ? 'bg-[#4680FF]/5 border-[#4680FF] text-[#4680FF]' : 'bg-[#F8F9FA] border-transparent text-[#8C8C8C] hover:border-[#F0F0F0]'}`}>
                    <input 
                      type="checkbox"
                      checked={formData.roleIds.includes(r.id)}
                      onChange={(e) => {
                        const newRoleIds = e.target.checked 
                          ? [...formData.roleIds, r.id]
                          : formData.roleIds.filter(id => id !== r.id);
                        setFormData({ ...formData, roleIds: newRoleIds });
                      }}
                      className="w-4 h-4 rounded border-[#D9D9D9] text-[#4680FF] focus:ring-[#4680FF]"
                    />
                    <span className="text-[10px] font-bold uppercase tracking-widest">{r.role_name === 'HR' ? t('hr_role' as any) : t('security_role' as any)}</span>
                  </label>
                ))}
              </div>
            </FormField>

            <div className="grid grid-cols-2 gap-4">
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

              <FormField label={t('access_profile_label' as any) || "Cấu hình Truy cập"}>
                <Select 
                  value={formData.access_profile_id}
                  onChange={(e) => setFormData({...formData, access_profile_id: e.target.value})}
                  className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold uppercase text-[10px] tracking-widest"
                >
                  <option value="">{t('select_profile_placeholder' as any) || "Mặc định (Toàn quyền)"}</option>
                  {accessProfiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </FormField>
            </div>
          </div>

          <div className="pt-4">
             <Button
                type="submit"
                className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-xl shadow-lg shadow-[#4680FF]/15 transition-all"
                isLoading={submitLoading}
             >
                {isEditMode ? t('update_personnel' as any) : t('provision_manager' as any)}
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
