"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Users, UserPlus, Search, CreditCard, Filter, ShieldEllipsis, ShieldX, UserMinus, AlertCircle, RefreshCw, Loader2, Plus, CheckCircle2, ChevronRight, ShieldCheck, Layers, Trash2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { FormField, Input, Select, Checkbox, Textarea, PasswordInput } from '@/components/shared/FormPrimitives';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { useDebounce } from '@/hooks';
import { Pagination } from '@/components/shared/Pagination';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRUsersPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [search, setSearch] = useState('');

  // useDebounce hook: fires API only after 500ms of inactivity
  const debouncedSearch = useDebounce(search, 500);

  // Reset to page 1 when debounced search changes
  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const { data: response, error, isLoading, mutate } = useSWR(
    `/users?page=${page}&limit=${limit}&search=${debouncedSearch}`, 
    fetcher
  );

  
  const [activeUser, setActiveUser] = useState<any>(null);
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isOffboardModalOpen, setIsOffboardModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOffboarding, setIsOffboarding] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [rfidInput, setRfidInput] = useState('');
  
  // Wizard State
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [onboardStep, setOnboardStep] = useState(1);
  const [onboardForm, setOnboardForm] = useState({
    full_name: '',
    email: '',
    id_card_number: '',
    employee_code: '',
    deptId: '',
    access_profile_id: '',
    rfid_uid: '',
    roleId: 2, 
    password: '',
  });

  const [departments, setDepartments] = useState<any[]>([]);
  const [accessProfiles, setAccessProfiles] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('[DEBUG] Fetching HR data...');
        const t = Date.now();
        const [deptsRes, profilesRes, rolesRes] = await Promise.all([
          apiClient.get(`/users/departments?t=${t}`),
          apiClient.get(`/access-profiles?t=${t}`),
          apiClient.get(`/users/roles?t=${t}`)
        ]);
        console.log('[DEBUG] Departments response:', deptsRes.data);
        console.log('[DEBUG] Access Profiles response:', profilesRes.data);
        console.log('[DEBUG] Roles response:', rolesRes.data);
        
        setDepartments(deptsRes.data);
        setAccessProfiles(profilesRes.data);
        setRoles(rolesRes.data);
      } catch (e) {
        console.error('[DEBUG] Failed to fetch HR data:', e);
      }
    };
    fetchData();
  }, []);

  const handleRevoke = async () => {
    if (!activeUser) return;
    if (activeUser.role?.role_name === 'SUPER_ADMIN') {
      toast({ title: 'TRUY CẬP BỊ TỪ CHỐI', message: 'Bạn không có quyền thu hồi access của Quản trị viên hệ thống.', variant: 'error' });
      return;
    }
    try {
      await apiClient.delete(`/users/credentials/${activeUser.activeRfidId}`);
      setIsRevokeModalOpen(false);
      toast({ title: 'THÀNH CÔNG', message: `Đã thu hồi quyền của nhân viên ${activeUser.full_name}.`, variant: 'success' });
      mutate();
    } catch (e: any) {
      toast({ title: 'LỖI HỆ THỐNG', message: e?.response?.data?.message || 'Có lỗi xảy ra khi thu hồi access.', variant: 'error' });
    }
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (onboardStep < 4) {
      setOnboardStep(prev => prev + 1);
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload = {
        ...onboardForm,
        roleIds: [onboardForm.roleId]
      };
      // Remove legacy singular if it exists in the spread
      delete (payload as any).roleId;

      await apiClient.post('/users', payload);
      setIsOnboardModalOpen(false);
      setOnboardStep(1);
      setOnboardForm({
        full_name: '',
        email: '',
        id_card_number: '',
        employee_code: '',
        deptId: '',
        access_profile_id: '',
        rfid_uid: '',
        roleId: 2,
        password: '',
      });
      toast({ title: 'TIẾP NHẬN THÀNH CÔNG', message: `Nhân sự ${onboardForm.full_name} đã được thêm vào hệ thống.`, variant: 'success' });
      mutate();
    } catch (e: any) {
      toast({ title: 'LỖI KHỞI TẠO', message: e?.response?.data?.message || 'Không thể tiếp nhận nhân sự mới.', variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateDept = async (deptId: string) => {
    if (!activeUser) return;
    try {
      await apiClient.patch(`/users/${activeUser.id}`, { deptId });
      toast({ title: 'ĐÃ CẬP NHẬT', message: 'Phòng ban của nhân sự đã được thay đổi.', variant: 'success' });
      mutate();
      // Sync local active user state
      const newDept = departments.find(d => d.id === deptId);
      setActiveUser({ ...activeUser, dept: newDept, department: newDept?.name });
    } catch (e: any) {
      toast({ title: 'LỖI PHÂN BỔ', message: e?.response?.data?.message || 'Không thể thay đổi phòng ban.', variant: 'error' });
    }
  };

  const handleAssignRfid = async () => {
    if (!activeUser || !rfidInput.trim()) return;
    if (activeUser.role?.role_name === 'SUPER_ADMIN') {
      toast({ title: 'THAO TÁC BỊ CẤM', message: 'HR không được phép cấp thẻ RFID cho Quản trị viên.', variant: 'error' });
      return;
    }
    try {
      setIsAssigning(true);
      await apiClient.put(`/users/${activeUser.id}/rfid`, { rfid_uid: rfidInput.trim() });
      setIsAssignModalOpen(false);
      setRfidInput('');
      toast({ title: 'CẬP NHẬT THÀNH CÔNG', message: `Đã gán thẻ RFID mới cho ${activeUser.full_name}.`, variant: 'success' });
      mutate();
    } catch (e: any) {
      toast({ title: 'LỖI TRUY CẬP', message: e?.response?.data?.message || 'Lỗi khi gán thẻ RFID.', variant: 'error' });
    } finally {
      setIsAssigning(false);
    }
  };

  const handleOffboard = async () => {
    if (!activeUser) return;
    if (activeUser.role?.role_name === 'SUPER_ADMIN') {
      toast({ title: 'THAO TÁC BỊ CẤM', message: 'Không thể Offboard Quản trị viên hệ thống.', variant: 'error' });
      return;
    }
    try {
      setIsOffboarding(true);
      await apiClient.patch(`/users/${activeUser.id}/offboard`);
      setIsOffboardModalOpen(false);
      toast({ title: 'OFFBOARD THÀNH CÔNG', message: `Nhân sự ${activeUser.full_name} đã bị đình chỉ và thu hồi quyền hạn.`, variant: 'success' });
      setActiveUser({ ...activeUser, status: 'SUSPENDED', activeRfid: undefined, activeRfidId: undefined });
      mutate();
    } catch (e: any) {
      toast({ title: 'LỖI OFFBOARD', message: e?.response?.data?.message || 'Có lỗi xảy ra khi thực hiện offboarding.', variant: 'error' });
    } finally {
      setIsOffboarding(false);
    }
  };

  const handleDelete = async () => {
    if (!activeUser) return;
    try {
      setIsDeleting(true);
      await apiClient.delete(`/users/${activeUser.id}`);
      setIsDeleteModalOpen(false);
      setActiveUser(null);
      toast({ title: 'ĐÃ XÓA', message: `Nhân sự ${activeUser.full_name} đã được gỡ khỏi hệ thống.`, variant: 'success' });
      mutate();
    } catch (e: any) {
      toast({ title: 'LỖI XÓA', message: e?.response?.data?.message || 'Không thể xóa nhân sự này.', variant: 'error' });
    } finally {
      setIsDeleting(false);
    }
  };

  const getActiveRfid = (user: any) => {
    const rfidGroup = user.credentials?.find((c: any) => c.is_active && c.cred_type === 'RFID');
    return rfidGroup ? { uid: rfidGroup.cred_value, id: rfidGroup.id } : null;
  };

  const users = response?.data || [];
  const total = response?.total || 0;
  const totalPages = Math.ceil(total / limit);

  if (error) return <div className="p-10 text-red-500 font-bold uppercase tracking-widest text-center italic">Failed to connect to Neural Directory</div>;

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('personnel' as any) || "Danh bạ Nhân sự Tổng thể"}
        description="Quản lý danh tính tập trung. Cấp phát định danh phần cứng và phân tích hoạt động của nhân sự."
        portalName={t('hr_portal_name')}
      >
        <div className="flex items-center space-x-4">
           <button onClick={() => mutate()} className="h-12 border border-[#F0F0F0] text-[#8C8C8C] hover:text-[#262626] font-bold font-sans uppercase text-[10px] tracking-widest px-6 rounded-none transition-all flex items-center space-x-2">
             <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
             <span>Đồng bộ Danh bạ</span>
           </button>
           <button 
             onClick={() => setIsOnboardModalOpen(true)}
             className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2 border-b-4 border-[#004AEB]"
           >
             <UserPlus size={16} />
             <span>Tiếp nhận Nhân sự</span>
           </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <div className="xl:col-span-8 space-y-6">
          <Card className="p-0 border-none shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[#F0F0F0] flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm group">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF] group-focus-within:text-[#4680FF] transition-colors" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc mã..." 
                  className="w-full pl-11 pr-4 py-3 bg-[#F8F9FA] border-none rounded-xl text-sm font-bold placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/5 transition-all outline-none"
                />
              </div>
              <div className="flex items-center space-x-2">
                 <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{total} Nhân sự</span>
              </div>
            </div>
            
            <div className="overflow-x-auto h-auto overflow-y-hidden custom-scrollbar">
              <table className="w-full text-left">
                <thead className="bg-[#F8F9FA] sticky top-0 z-20">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Thông tin Nhân sự</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Email</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Quyền hạn Truy cập</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Trạng thái</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Mã thẻ UID</th>
                    <th className="px-8 py-5 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F9FA]">
                  {isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i}>
                        <td className="px-8 py-5"><Skeleton className="h-10 w-48" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-4 w-36" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-4 w-24" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-6 w-16" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-4 w-20" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-8 w-8 ml-auto" /></td>
                      </tr>
                    ))
                  ) : (
                    users.map((user: any) => {
                      const activeRfid = getActiveRfid(user);
                      return (
                        <tr 
                          key={user.id} 
                          className={`group hover:bg-[#F0F4FF]/30 cursor-pointer transition-all ${activeUser?.id === user.id ? 'bg-[#F0F4FF]' : ''}`}
                          onClick={() => setActiveUser({ ...user, activeRfid: activeRfid?.uid, activeRfidId: activeRfid?.id })}
                        >
                          <td className="px-8 py-5">
                            <div className="flex items-center space-x-4">
                              <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold font-sans text-xs transition-transform ${activeUser?.id === user.id ? 'bg-[#4680FF] text-white scale-105 shadow-md shadow-blue-100' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                                {user.full_name?.charAt(0)}
                              </div>
                              <div>
                                <p className="font-bold text-[#262626] text-sm">{user.full_name}</p>
                                <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest mt-0.5">{user.employee_code || user.id.split('-')[0]}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-5">
                            <p className="text-[12px] text-[#4680FF] font-medium">{user.email}</p>
                          </td>
                          <td className="px-8 py-5">
                             <div className="flex items-center space-x-2 text-[#8C8C8C]">
                                <ShieldEllipsis size={14} className="text-[#4680FF]" />
                                <span className="text-[11px] font-bold uppercase tracking-tight">{user.role?.role_name || 'Subject'}</span>
                             </div>
                          </td>
                          <td className="px-8 py-5">
                             <span className={`px-3 py-1 rounded-full text-[9px] font-bold font-sans uppercase tracking-widest ${
                                user.status === 'ACTIVE' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                             }`}>
                               {user.status}
                             </span>
                          </td>
                          <td className="px-8 py-5">
                            {activeRfid ? (
                               <div className="flex items-center space-x-3 bg-[#F0F4FF]/50 border border-[#4680FF]/10 py-1.5 px-3 rounded-xl w-fit group-hover:bg-white transition-all shadow-sm shadow-blue-500/5">
                                 <div className="w-6 h-6 bg-white text-[#4680FF] rounded-lg flex items-center justify-center shadow-sm">
                                   <CreditCard size={12} />
                                 </div>
                                 <span className="text-[11px] font-bold font-mono text-[#4680FF] tracking-widest">
                                   {activeRfid.uid}
                                 </span>
                               </div>
                            ) : (
                               <div className="flex items-center space-x-2 opacity-50">
                                 <CreditCard size={14} className="text-[#BFBFBF]" />
                                 <span className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Chưa gán thẻ</span>
                               </div>
                            )}
                          </td>
                          <td className="px-8 py-5 text-right">
                            <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={(e) => { e.stopPropagation(); setActiveUser({ ...user, activeRfid: activeRfid?.uid, activeRfidId: activeRfid?.id }); setIsAssignModalOpen(true); }}
                                className="h-8 w-8 bg-[#4680FF] text-white flex items-center justify-center rounded-lg hover:bg-[#004AEB] transition-all"
                              >
                                <Plus size={16} />
                              </button>
                              <Link href={`/hr/users/${user.id}`} onClick={(e) => e.stopPropagation()}>
                                <button className="text-[9px] font-bold uppercase tracking-widest text-[#4680FF] bg-[#F0F4FF] hover:bg-[#4680FF] hover:text-white px-3 py-2 rounded-lg border border-[#4680FF]/20 transition-all">
                                  HỒ SƠ &amp; SỬA
                                </button>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-6 bg-[#F8F9FA] border-t border-[#F0F0F0]">
                 <Pagination 
                   currentPage={page}
                   totalPages={totalPages}
                   onPageChange={setPage}
                   totalItems={total}
                   itemsPerPage={limit}
                 />
              </div>
            )}
          </Card>
        </div>

        <div className="xl:col-span-4 space-y-8">
           <Card className="p-10 border-none shadow-sm relative overflow-hidden group min-h-[600px]">
              <div className="relative z-10 space-y-12">
                 <div className="flex items-center justify-between">
                    <div className="w-10 h-10 bg-[#F0F4FF] text-[#4680FF] rounded-xl flex items-center justify-center">
                       <CreditCard size={20} />
                    </div>
                    <span className="text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626]">Trung tâm Định danh</span>
                 </div>

                 {activeUser ? (
                   <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                      <div className="p-6 bg-[#F8F9FA] rounded-2xl border border-[#F0F0F0] relative overflow-hidden">
                         <div className="absolute top-0 right-0 w-24 h-24 bg-[#4680FF]/5 rounded-full -mr-10 -mt-10" />
                         
                         <div className="relative z-10">
                            <p className="text-[10px] font-extrabold font-sans text-[#4680FF] uppercase tracking-widest mb-4 opacity-60">Hồ sơ Nhân sự</p>
                            <p className="text-2xl font-black font-sans text-[#1A1A1A] tracking-tight truncate leading-tight mb-2">{activeUser.full_name}</p>
                            <p className="text-[12px] font-bold text-[#8C8C8C] uppercase tracking-widest">{activeUser.employee_code || activeUser.id.split('-')[0]} • {activeUser.role?.role_name || 'Subject'}</p>
                            
                            <div className="mt-12 space-y-4">
                               <div className="flex items-center justify-between">
                                  <label className="text-[10px] font-extrabold font-sans text-[#1A1A1A] uppercase tracking-widest flex items-center">
                                     <div className="w-1.5 h-1.5 bg-[#4680FF] rounded-full mr-2" />
                                     Phân bổ Phòng ban
                                  </label>
                               </div>
                               <Select 
                                 value={activeUser.dept?.id || ''}
                                 onChange={(e) => handleUpdateDept(e.target.value)}
                                 className="h-11 text-[11px] font-bold bg-white border-[#E8E8E8] shadow-sm hover:border-[#4680FF] transition-all rounded-xl"
                               >
                                 <option value="">Chưa phân bổ</option>
                                 {departments.map((d, i) => (
                                   <option key={d.id || i} value={d.id}>{d.name}</option>
                                 ))}
                               </Select>
                            </div>
                         </div>
                      </div>

                      <div className="space-y-6">
                         <div className="space-y-3">
                           <label className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest ml-1">UID Thẻ hiện tại</label>
                           <div className="w-full h-12 flex items-center justify-center bg-[#F8F9FA] rounded-xl text-sm font-bold font-sans text-[#BFBFBF] font-mono uppercase border border-dashed border-[#F0F0F0]">
                              {activeUser.activeRfid || 'CHƯA GÁN THẺ'}
                           </div>
                         </div>
                         
                         <div className="grid grid-cols-1 gap-3">
                            <button 
                              onClick={() => setIsAssignModalOpen(true)}
                              className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-md shadow-blue-100 flex items-center justify-center space-x-2"
                            >
                               <CreditCard size={14} />
                               <span>Cấp thẻ RFID</span>
                            </button>
                            {activeUser.activeRfid && activeUser.role?.role_name !== 'SUPER_ADMIN' && (
                               <button 
                                 onClick={() => setIsRevokeModalOpen(true)}
                                 className="w-full h-12 bg-white text-red-500 border-2 border-red-50 hover:bg-red-50 font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center space-x-2"
                               >
                                  <ShieldX size={16} />
                                  <span>Thu hồi Truy cập</span>
                               </button>
                            )}
                            {activeUser.role?.role_name !== 'SUPER_ADMIN' && activeUser.status !== 'SUSPENDED' && (
                               <button 
                                 onClick={() => setIsOffboardModalOpen(true)}
                                 className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-red-500/20"
                               >
                                  <UserMinus size={16} />
                                  <span>{t('offboard_one_click')}</span>
                               </button>
                            )}
                            {activeUser.role?.role_name !== 'SUPER_ADMIN' && (
                               <button 
                                 onClick={() => setIsDeleteModalOpen(true)}
                                 className="w-full h-12 bg-white text-red-500 border-2 border-red-100 hover:bg-red-50 font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center space-x-2"
                               >
                                  <Trash2 size={16} />
                                  <span>{t('delete_personnel')}</span>
                               </button>
                            )}
                         </div>
                      </div>
                   </div>
                 ) : (
                   <div className="py-20 text-center space-y-4 border border-dashed border-[#F0F0F0] rounded-3xl">
                      <Users size={24} className="mx-auto text-[#D9D9D9]" />
                      <p className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Chọn Nhân sự<br/>để Quản lý Định danh</p>
                   </div>
                 )}
              </div>
           </Card>

           <Card className="p-6 bg-amber-50/30 border-amber-100 flex items-start space-x-4">
              <AlertCircle size={20} className="text-amber-500 shrink-0" />
              <div>
                 <p className="text-[10px] font-bold font-sans text-amber-600 uppercase tracking-widest mb-1">Cảnh báo An ninh</p>
                 <p className="text-[9px] font-bold text-amber-800 leading-relaxed uppercase tracking-tight">
                    Thu hồi quyền truy cập sẽ lập tức đưa thẻ vào danh sách đen của mạng lưới IoT SAMS. Hành động này sẽ được ghi nhật ký điều tra.
                 </p>
              </div>
           </Card>
        </div>
      </div>

      {/* Assign RFID Modal */}
      <Modal isOpen={isAssignModalOpen} onClose={() => setIsAssignModalOpen(false)} title="Cấp phát Hardware Token">
        <div className="p-8 space-y-8 text-center">
          <div className="w-20 h-20 bg-blue-50 text-[#4680FF] rounded-none flex items-center justify-center mx-auto border-4 border-blue-100 shadow-xl shadow-blue-900/5 transition-transform hover:scale-105 duration-500">
            <CreditCard size={40} />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold text-[#262626] uppercase italic tracking-tight">Cấp phát Hardware Token</h3>
            <p className="text-[12px] text-[#8C8C8C] px-4 leading-relaxed font-medium"> Cấp mới mã vật lý sẽ tự động vô hiệu hóa bất kỳ thẻ nào đã cấp trước đó cho <span className="text-[#4680FF] font-bold">{activeUser?.full_name}</span>.</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest ml-1">UID Thẻ Hardware (HEX)</label>
              <input
                type="text"
                value={rfidInput}
                onChange={(e) => setRfidInput(e.target.value)}
                placeholder="VD: 88A244C1"
                className="w-full h-14 bg-[#F8F9FA] border-none rounded-2xl px-6 text-sm font-bold font-mono text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none transition-all placeholder-[#D9D9D9] text-center"
              />
            </div>

            <div className="flex space-x-3">
              <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 h-14 border border-[#F0F0F0] text-[10px] font-bold uppercase tracking-widest text-[#BFBFBF] hover:text-[#262626] hover:bg-[#F8F9FA] transition-all">Hủy bỏ</button>
              <button
                onClick={handleAssignRfid}
                disabled={isAssigning || !rfidInput.trim()}
                className="flex-1 h-14 bg-[#4680FF] text-white font-bold uppercase tracking-widest text-[10px] shadow-xl shadow-blue-500/20 hover:bg-[#004AEB] transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isAssigning ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                <span>{isAssigning ? 'Đang đồng bộ...' : 'Xác nhận Cấp thẻ'}</span>
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Revocation Confirmation Modal */}
      <Modal
        isOpen={isRevokeModalOpen}
        onClose={() => setIsRevokeModalOpen(false)}
        title="Thu hồi Truy cập Khẩn cấp"
      >
        <div className="p-8 text-center space-y-8">
          <div className="w-20 h-20 bg-red-50 text-red-600 rounded-none border-4 border-red-100 flex items-center justify-center mx-auto shadow-xl shadow-red-900/5">
            <UserMinus size={40} />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold font-sans text-[#262626] uppercase italic">Xác nhận Thu hồi?</h3>
            <p className="text-xs font-medium text-[#8C8C8C] px-6">
              Bạn đang chuẩn bị chấm dứt lập tức toàn bộ quyền truy cập của <span className="font-bold font-sans text-[#262626]">{activeUser?.full_name}</span>. Mã RFID liên kết <span className="font-mono text-red-500">{activeUser?.activeRfid}</span> sẽ bị đưa vào danh sách đen toàn cầu.
            </p>
          </div>

          <div className="flex space-x-3 pt-4">
            <button onClick={() => setIsRevokeModalOpen(false)} className="flex-[1] h-14 bg-[#F8F9FA] text-[#8C8C8C] font-bold uppercase tracking-widest text-[10px] hover:text-[#262626] transition-all">Hủy bỏ</button>
            <button
              onClick={handleRevoke}
              className="flex-[2] h-14 bg-white border-2 border-red-600 text-red-600 hover:bg-red-50 font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center space-x-2"
            >
              <span>Xác nhận Thu hồi</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* 1-Click Offboard Confirmation Modal */}
      <Modal
        isOpen={isOffboardModalOpen}
        onClose={() => setIsOffboardModalOpen(false)}
        title="Quy trình Offboarding 1-Chạm"
      >
        <div className="p-8 text-center space-y-8">
          <div className="w-20 h-20 bg-red-50 text-red-600 rounded-none border-4 border-red-100 flex items-center justify-center mx-auto shadow-xl shadow-red-900/5">
            <ShieldX size={40} />
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-bold font-sans text-[#262626] uppercase tracking-tight text-red-600">Offboard Nhân sự?</h3>
            <p className="text-xs font-bold text-[#8C8C8C] leading-relaxed uppercase tracking-wider px-4">
              Bạn chuẩn bị thực hiện quy trình <span className="font-extrabold text-red-600">1-Click Offboarding</span> đối với nhân sự <span className="text-[#262626] underline decoration-red-500 decoration-2">{activeUser?.full_name}</span>.
            </p>
            <div className="bg-red-50 border border-red-100 p-4 text-left space-y-2 mt-4">
              <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest flex items-center"><CheckCircle2 size={12} className="mr-2" /> 1. Chuyển trạng thái <strong className="ml-1"> SUSPENDED</strong>.</p>
              <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest flex items-center"><CheckCircle2 size={12} className="mr-2" /> 2. Vô hiệu hóa Hardware Token.</p>
              <p className="text-[10px] font-bold text-red-800 uppercase tracking-widest flex items-center"><CheckCircle2 size={12} className="mr-2" /> 3. Protocol cách ly MQTT ESP32.</p>
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <button onClick={() => setIsOffboardModalOpen(false)} className="flex-[1] h-12 bg-[#F8F9FA] text-[#8C8C8C] font-bold uppercase tracking-widest text-[10px] hover:text-[#262626] transition-all">Hủy</button>
            <button
              onClick={handleOffboard}
              disabled={isOffboarding}
              className="flex-[2] h-12 bg-red-600 hover:bg-red-700 text-white font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center space-x-2"
            >
              {isOffboarding ? <Loader2 size={16} className="animate-spin" /> : <AlertCircle size={16} />}
              <span>{isOffboarding ? 'Đang thực hiện...' : 'XÁC NHẬN OFFBOARD'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Onboarding Wizard Modal */}
      <Modal
        isOpen={isOnboardModalOpen}
        onClose={() => setIsOnboardModalOpen(false)}
        title="Trình tiếp nhận Nhân sự mới"
      >
        <div className="bg-[#F8F9FA] px-10 py-4 flex items-center justify-between border-b border-[#F0F0F0]">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className="flex items-center space-x-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${onboardStep >= s ? 'bg-[#4680FF] text-white shadow-md shadow-blue-100' : 'bg-white text-[#BFBFBF] border border-[#F0F0F0]'}`}>
                {onboardStep > s ? '✓' : s}
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-widest ${onboardStep >= s ? 'text-[#4680FF]' : 'text-[#BFBFBF]'}`}>
                {s === 1 ? 'Định danh' : s === 2 ? 'Quyền hạn' : s === 3 ? 'Phần cứng' : 'Kiểm duyệt'}
              </span>
              {s < 4 && <div className="w-8 h-px bg-[#F0F0F0] mx-2" />}
            </div>
          ))}
        </div>

        <form onSubmit={handleOnboard} className="p-8 space-y-8 bg-white max-h-[70vh] overflow-y-auto custom-scrollbar">
          {onboardStep === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#4680FF] pl-3">Bước 1: Thông tin Nhân sự</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField label="Họ và Tên" required>
                  <Input
                    value={onboardForm.full_name}
                    onChange={(e) => setOnboardForm({ ...onboardForm, full_name: e.target.value })}
                    placeholder="VD: Nguyễn Văn A"
                    required
                  />
                </FormField>
                <FormField label="Địa chỉ Email" required>
                  <Input
                    type="email"
                    value={onboardForm.email}
                    onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                    placeholder="email@congty.com"
                    required
                  />
                </FormField>
                <FormField label="Mã Nhân viên" required>
                  <Input
                    value={onboardForm.employee_code}
                    onChange={(e) => setOnboardForm({ ...onboardForm, employee_code: e.target.value })}
                    placeholder="VD: NV001"
                    required
                  />
                </FormField>
                <FormField label="Số CMND/CCCD" required>
                  <Input
                    value={onboardForm.id_card_number}
                    onChange={(e) => setOnboardForm({ ...onboardForm, id_card_number: e.target.value })}
                    placeholder="VD: 00120101XXXX"
                    required
                  />
                </FormField>
                <FormField label={t('password_init_label')} required>
                  <Input
                    type="password"
                    value={onboardForm.password}
                    onChange={(e) => setOnboardForm({ ...onboardForm, password: e.target.value })}
                    placeholder={t('password_placeholder')}
                    required
                  />
                </FormField>
                <FormField label="Phòng ban Phân bổ" required className="md:col-span-1">
                  <Select
                    value={onboardForm.deptId}
                    onChange={(e) => setOnboardForm({ ...onboardForm, deptId: e.target.value })}
                    required
                  >
                    <option value="">Chọn Phòng Ban</option>
                    {departments.map((d, i) => (
                      <option key={d.id || i} value={d.id}>{d.name}</option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="space-y-4 pt-6 mt-6 border-t border-[#F0F0F0]">
                <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#4680FF] pl-3">{t('role_assignment')}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {roles.map(r => (
                    <div
                      key={r.id}
                      onClick={() => setOnboardForm({ ...onboardForm, roleId: r.id })}
                      className={`p-4 border-2 rounded-2xl cursor-pointer transition-all flex items-center justify-between ${onboardForm.roleId === r.id ? 'border-[#4680FF] bg-blue-50/30' : 'border-[#F0F0F0] hover:border-[#BFBFBF]'}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${onboardForm.roleId === r.id ? 'bg-[#4680FF] text-white' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                          {r.role_name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[11px] font-bold text-[#262626] uppercase tracking-tight">{r.role_name}</p>
                        </div>
                      </div>
                      {onboardForm.roleId === r.id && <div className="w-3 h-3 rounded-full bg-[#4680FF]" />}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {onboardStep === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#4680FF] pl-3">Bước 2: Gán Hạn mức Truy cập</p>
              <div className="grid grid-cols-1 gap-3">
                {accessProfiles.length === 0 ? (
                  <div className="p-10 text-center border-2 border-dashed border-[#F0F0F0] rounded-2xl">
                    <Layers size={32} className="mx-auto text-[#D9D9D9] mb-4" />
                    <p className="text-sm font-bold text-[#BFBFBF]">Chưa có bản mẫu quyền hạn nào.</p>
                    <Link href="/hr/profiles" className="text-[10px] text-[#4680FF] font-bold uppercase underline mt-2 inline-block">Tạo Profile mẫu</Link>
                  </div>
                ) : (
                  accessProfiles.map(p => (
                    <div
                      key={p.id}
                      onClick={() => setOnboardForm({ ...onboardForm, access_profile_id: p.id })}
                      className={`p-4 border-2 rounded-2xl cursor-pointer transition-all flex items-center justify-between ${onboardForm.access_profile_id === p.id ? 'border-[#4680FF] bg-blue-50/30' : 'border-[#F0F0F0] hover:border-[#BFBFBF]'}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${onboardForm.access_profile_id === p.id ? 'bg-[#4680FF] text-white shadow-md shadow-blue-100' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                          <ShieldCheck size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#262626]">{p.name}</p>
                          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{p.accessRules?.length || 0} Quy tắc An ninh</p>
                        </div>
                      </div>
                      {onboardForm.access_profile_id === p.id && <div className="w-4 h-4 rounded-full bg-[#4680FF] border-2 border-white" />}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {onboardStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#4680FF] pl-3">Bước 3: Khởi tạo Hardware</p>
              <div className="p-8 text-center space-y-6 border-2 border-dashed border-[#F0F0F0] rounded-3xl">
                <div className="w-16 h-16 bg-blue-50 text-[#4680FF] rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-100">
                  <CreditCard size={32} />
                </div>
                <div className="space-y-2">
                  <h4 className="text-lg font-bold text-[#262626]">Gán thẻ RFID định danh</h4>
                  <p className="text-[11px] text-[#8C8C8C] px-6 uppercase font-bold tracking-tight leading-relaxed">Vui lòng quét thẻ hoặc nhập mã thẻ Hardware Token sẽ cấp cho nhân sự này.</p>
                </div>
                <div className="max-w-[240px] mx-auto">
                  <Input
                    value={onboardForm.rfid_uid}
                    onChange={(e) => setOnboardForm({ ...onboardForm, rfid_uid: e.target.value.toUpperCase() })}
                    placeholder="VD: 88A244C1"
                    className="text-center font-mono font-bold h-12 tracking-widest"
                  />
                </div>
              </div>
            </div>
          )}

          {onboardStep === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest border-l-2 border-[#4680FF] pl-3">Bước 4: Kiểm tra & Xác nhận</p>
              <div className="bg-[#F8F9FA] rounded-3xl p-6 space-y-4 border border-[#F0F0F0]">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Họ và Tên</p>
                    <p className="text-base font-black text-[#262626] font-sans">{onboardForm.full_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Mã Nhân viên</p>
                    <p className="text-sm font-bold text-[#4680FF] font-mono">{onboardForm.employee_code}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-[#F0F0F0] pt-4">
                  <div>
                    <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest uppercase">Phòng ban</p>
                    <p className="text-[11px] font-bold text-[#262626]">{departments.find(d => d.id === onboardForm.deptId)?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest uppercase">Email</p>
                    <p className="text-[11px] font-bold text-[#262626] truncate">{onboardForm.email}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest uppercase">Mẫu Quyền hạn</p>
                    <p className="text-[11px] font-bold text-green-600">{accessProfiles.find(p => p.id === onboardForm.access_profile_id)?.name || 'Mặc định'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest uppercase">Vai trò Hệ thống</p>
                    <p className="text-[11px] font-bold text-amber-600">{roles.find(r => r.id === onboardForm.roleId)?.role_name || 'GUEST'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest uppercase">Mã thẻ RFID</p>
                    <p className="text-[11px] font-bold text-[#4680FF] font-mono">{onboardForm.rfid_uid || 'Chưa gán'}</p>
                  </div>
                </div>
                <div className="p-4 bg-blue-50 rounded-xl flex items-start space-x-3">
                  <AlertCircle size={18} className="text-[#4680FF] shrink-0" />
                  <p className="text-[10px] font-bold text-blue-700 leading-relaxed uppercase tracking-tight">
                    Nhấn hoàn tất sẽ thực hiện ghi nhận giao dịch vào bản đồ an ninh và đồng bộ mã thẻ xuống toàn bộ các nút mạng IoT.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex space-x-3 pt-6 border-t border-[#F0F0F0]">
            <button
              type="button"
              onClick={() => onboardStep === 1 ? setIsOnboardModalOpen(false) : setOnboardStep(prev => prev - 1)}
              className="flex-1 h-12 border border-[#F0F0F0] text-[10px] font-bold uppercase tracking-widest text-[#8C8C8C] hover:text-[#262626] transition-all"
            >
              {onboardStep === 1 ? 'Hủy bỏ' : 'Quay lại'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (onboardStep === 1 && !onboardForm.full_name)}
              className={`flex-[2] h-12 text-white font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center space-x-2 shadow-lg ${onboardStep === 4 ? 'bg-green-600 hover:bg-green-700 shadow-green-500/20' : 'bg-[#4680FF] hover:bg-[#004AEB] shadow-blue-500/20'}`}
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : (onboardStep === 4 ? <ShieldCheck size={16} /> : <ChevronRight size={16} />)}
              <span>{isSubmitting ? 'Đang đồng bộ...' : onboardStep === 4 ? 'Hoàn tất Onboarding' : 'Tiếp tục'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Identity Deletion Confirmation */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={t('confirm_delete_title')}
      >
        <div className="p-8 text-center space-y-8">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-none border-4 border-red-200 flex items-center justify-center mx-auto shadow-xl shadow-red-900/5 transition-transform hover:scale-110 duration-500">
            <Trash2 size={40} />
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-bold font-sans text-[#262626] uppercase tracking-tight text-red-600 italic underline decoration-red-200 decoration-4 underline-offset-8 decoration-wavy">XÁC NHẬN XÓA VĨNH VIỄN?</h3>
            <p className="text-xs font-bold text-[#8C8C8C] leading-relaxed uppercase tracking-wider px-4">
              {t('confirm_delete_msg').replace('{{name}}', activeUser?.full_name)}
            </p>
          </div>

          <div className="flex space-x-3 pt-4">
            <button onClick={() => setIsDeleteModalOpen(false)} className="flex-[1] h-12 bg-white border border-[#F0F0F0] text-[#8C8C8C] font-bold uppercase tracking-widest text-[10px] hover:text-[#262626] transition-all rounded-xl">Hủy</button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex-[2] h-12 bg-red-600 hover:bg-black text-white font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center space-x-2 shadow-lg shadow-red-500/20 rounded-xl"
            >
              {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              <span>{isDeleting ? 'Đang tiêu hủy...' : 'XÁC NHẬN TIÊU HỦY'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
