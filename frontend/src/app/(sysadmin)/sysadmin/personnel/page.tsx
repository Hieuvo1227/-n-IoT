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
}

export default function PersonnelManagementPage() {
  const { user: currentUser } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [personnel, setPersonnel] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    roleId: '',
    employee_code: '',
  });

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, rolesRes] = await Promise.all([
        apiClient.get('/users/admins'),
        apiClient.get('/roles'),
      ]);
      setPersonnel(usersRes.data);
      // Filter roles to only show HR and SECURITY for provisioning
      setRoles(rolesRes.data.filter((r: Role) => ['HR', 'SECURITY'].includes(r.role_name)));
    } catch (error) {
      console.error('Failed to fetch personnel data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredPersonnel = personnel.filter(p => {
    const matchesSearch = 
      p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.employee_code && p.employee_code.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesRole = roleFilter === 'ALL' || p.role?.role_name === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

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
      });
      toast({
        title: 'Personnel Provisioned',
        message: `Manager "${formData.full_name}" has been successfully granted system access.`,
        variant: 'success'
      });
      fetchData();
    } catch (error) {
      console.error('Provisioning failed', error);
      toast({
        title: 'Provisioning Error',
        message: 'Failed to provision new manager. Email might already be in use.',
        variant: 'error'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const isConfirmed = await confirm({
      title: 'Decommission Administrator',
      message: 'Are you sure you want to remove this administrative account? This action is immutable in audit logs.',
      type: 'danger',
      confirmText: 'Confirm Removal'
    });

    if (isConfirmed) {
      try {
        await apiClient.delete(`/users/${id}`);
        toast({
          title: 'Account Decommissioned',
          message: 'The administrative account has been successfully removed from the registry.',
          variant: 'success'
        });
        fetchData();
      } catch (error) {
        console.error('Deletion failed', error);
        toast({
          title: 'Registry Error',
          message: 'Failed to decommissioning account. Audit log might be locked.',
          variant: 'error'
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('personnel' as any) || "System Personnel"}
        description="High-Level Role Management - Administer HR and Security accounts."
        portalName="SYSADMIN"
      >
        <button 
          onClick={() => setIsModalOpen(true)}
          className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-3 border-b-4 border-[#004AEB]"
        >
          <UserPlus size={16} />
          <span>Provision Manager</span>
        </button>
      </PageHeader>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-[#F0F0F0] flex flex-col lg:flex-row lg:items-center gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" size={16} />
          <input 
            type="text" 
            placeholder="Search by name, email, or employee code..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F8F9FA] border-none rounded-2xl pl-12 pr-6 py-3 text-[11px] font-bold tracking-widest uppercase outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all placeholder:text-[#BFBFBF]" 
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-xl border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Role:</span>
            <select 
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">ALL ROLES</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="HR">HR</option>
              <option value="SECURITY">SECURITY</option>
            </select>
          </div>
          <div className="flex items-center space-x-2 bg-[#F8F9FA] px-4 py-1.5 rounded-xl border border-[#F0F0F0]">
            <span className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest">Status:</span>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-[10px] font-bold font-sans uppercase tracking-widest outline-none cursor-pointer text-[#262626]"
            >
              <option value="ALL">ALL STATUS</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
          <button 
            onClick={() => {setSearchQuery(''); setRoleFilter('ALL'); setStatusFilter('ALL');}}
            className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-xl flex items-center space-x-1"
          >
            <X size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
         <Card className="overflow-hidden p-0 border-[#F0F0F0]">
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Administrator</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Access Role</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em]">Account Status</th>
                        <th className="px-6 py-4 text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.1em] text-center">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F9FA]">
                     {loading ? (
                       Array(4).fill(0).map((_, i) => (
                         <tr key={i} className="animate-pulse">
                           <td colSpan={4} className="px-6 py-8"><div className="h-4 bg-gray-50 rounded w-full" /></td>
                         </tr>
                       ))
                     ) : filteredPersonnel.length === 0 ? (
                       <tr>
                         <td colSpan={4} className="px-6 py-20 text-center">
                            <div className="flex flex-col items-center space-y-3">
                               <div className="w-12 h-12 bg-[#F8F9FA] rounded-xl flex items-center justify-center text-[#BFBFBF]">
                                  <Users size={24} />
                               </div>
                               <p className="text-sm font-bold text-[#8C8C8C]">No personnel matches your filters.</p>
                            </div>
                         </td>
                       </tr>
                     ) : filteredPersonnel.map((user) => (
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
                                 <span className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-tight">{user.status}</span>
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
         </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Provision Administrative Personnel"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <FormField label="Full Name">
              <Input 
                value={formData.full_name}
                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                placeholder="Manager Name"
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              />
            </FormField>
            
            <div className="grid grid-cols-2 gap-4">
               <FormField label="Email Address">
                  <Input 
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@sams.com"
                    required
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
                  />
               </FormField>
               <FormField label="Personnel ID (Optional)">
                  <Input 
                    value={formData.employee_code}
                    onChange={(e) => setFormData({...formData, employee_code: e.target.value})}
                    placeholder="e.g. AD001"
                    className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold uppercase"
                  />
               </FormField>
            </div>

            <FormField label="System Password">
              <Input 
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                placeholder="••••••••"
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              />
            </FormField>

            <FormField label="Privileged Role">
              <Select 
                value={formData.roleId}
                onChange={(e) => setFormData({...formData, roleId: e.target.value})}
                required
                className="h-12 bg-[#F8F9FA] border-none rounded-xl px-4 font-bold"
              >
                <option value="">Select Domain Role</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.role_name}</option>)}
              </Select>
            </FormField>
          </div>

          <div className="pt-4">
             <Button
                type="submit"
                className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-xl shadow-lg shadow-[#4680FF]/15 transition-all"
                isLoading={submitLoading}
             >
                Provision Account
             </Button>
          </div>
        </form>
      </Modal>

      <div className="flex items-center space-x-3 bg-white p-4 rounded-2xl border border-[#F0F0F0]">
         <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
            <ShieldAlert size={18} className="text-amber-500" />
         </div>
         <div>
            <p className="text-xs font-bold font-sans text-[#262626]">Audit Policy Reminder</p>
            <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-tight">All management actions in this module are logged with the executor's identity.</p>
         </div>
      </div>
    </div>
  );
}
