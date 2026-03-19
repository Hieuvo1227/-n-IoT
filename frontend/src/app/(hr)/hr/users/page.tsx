import React, { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Users, UserPlus, Search, CreditCard, Filter, ShieldEllipsis, ShieldX, UserMinus, AlertCircle, RefreshCw, Loader2, Plus, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function HRUsersPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const { data, error, isLoading, mutate } = useSWR('/users', fetcher);
  
  const [activeUser, setActiveUser] = useState<any>(null);
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [rfidInput, setRfidInput] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [search, setSearch] = useState('');

  const handleRevoke = async () => {
    if (!activeUser) return;
    try {
      await apiClient.delete(`/users/credentials/${activeUser.activeRfidId}`);
      setIsRevokeModalOpen(false);
      toast({
        title: 'THÀNH CÔNG',
        message: `Đã thu hồi quyền của nhân viên ${activeUser.full_name}.`,
        variant: 'success'
      });
      mutate();
    } catch (e: any) {
      toast({
        title: 'LỖI HỆ THỐNG',
        message: e?.response?.data?.message || 'Có lỗi xảy ra khi thu hồi access.',
        variant: 'error'
      });
    }
  };

  const handleAssignRfid = async () => {
    if (!activeUser || !rfidInput.trim()) return;
    try {
      setIsAssigning(true);
      await apiClient.put(`/users/${activeUser.id}/rfid`, { rfid_uid: rfidInput.trim() });
      setIsAssignModalOpen(false);
      setRfidInput('');
      toast({
        title: 'CẬP NHẬT THÀNH CÔNG',
        message: `Đã gán thẻ RFID mới cho ${activeUser.full_name}.`,
        variant: 'success'
      });
      mutate();
    } catch (e: any) {
      toast({
        title: 'LỖI TRUY CẬP',
        message: e?.response?.data?.message || 'Lỗi khi gán thẻ RFID.',
        variant: 'error'
      });
    } finally {
      setIsAssigning(false);
    }
  };

  const users = data || [];
  const filteredUsers = users.filter((u: any) => 
    u.full_name?.toLowerCase().includes(search.toLowerCase()) || 
    u.employee_code?.toLowerCase().includes(search.toLowerCase())
  );

  const getActiveRfid = (user: any) => {
    const rfidGroup = user.credentials?.find((c: any) => c.is_active && c.cred_type === 'RFID');
    return rfidGroup ? { uid: rfidGroup.cred_value, id: rfidGroup.id } : null;
  };

  if (error) return <div className="p-10 text-red-500 font-bold uppercase tracking-widest text-center italic">Failed to connect to Neural Directory</div>;

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('personnel' as any) || "Personnel Directory"}
        description="Unified identity management. Provision hardware credentials and analyze subject activity."
        portalName="HR"
      >
        <div className="flex items-center space-x-4">
           <button onClick={() => mutate()} className="h-12 border border-[#F0F0F0] text-[#8C8C8C] hover:text-[#262626] font-bold font-sans uppercase text-[10px] tracking-widest px-6 rounded-none transition-all flex items-center space-x-2">
             <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
             <span>Sync Directory</span>
           </button>
           <button className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center space-x-2 border-b-4 border-[#004AEB]">
             <UserPlus size={16} />
             <span>Onboard Subject</span>
           </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        <div className="xl:col-span-3 space-y-6">
          <Card className="p-0 border-none shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[#F0F0F0] flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm group">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF] group-focus-within:text-[#4680FF] transition-colors" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Identify by name or ID..." 
                  className="w-full pl-11 pr-4 py-3 bg-[#F8F9FA] border-none rounded-xl text-sm font-bold placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/5 transition-all outline-none"
                />
              </div>
              <button className="flex items-center space-x-2 px-4 py-3 border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] hover:bg-[#F8F9FA] transition-all">
                 <Filter size={14} />
                 <span>Filter Segments</span>
              </button>
            </div>
            
            <div className="overflow-x-auto h-[500px] overflow-y-auto custom-scrollbar">
              <table className="w-full text-left">
                <thead className="bg-[#F8F9FA] sticky top-0 z-20">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Personnel Label</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Access Role</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Status</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Token UID</th>
                    <th className="px-8 py-5 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F9FA]">
                  {isLoading ? (
                    [...Array(6)].map((_, i) => (
                      <tr key={i}>
                        <td className="px-8 py-5"><Skeleton className="h-10 w-48" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-4 w-24" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-6 w-16" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-4 w-20" /></td>
                        <td className="px-8 py-5"><Skeleton className="h-8 w-8 ml-auto" /></td>
                      </tr>
                    ))
                  ) : filteredUsers.map((user: any) => {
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
                              {user.full_name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-[#262626] text-sm">{user.full_name}</p>
                              <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest mt-0.5">{user.employee_code || user.id.split('-')[0]}</p>
                            </div>
                          </div>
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
                             <span className="inline-flex px-3 py-1 bg-white text-[#4680FF] rounded-lg text-[10px] font-bold font-sans uppercase tracking-widest border border-[#F0F0F0]">
                               {activeRfid.uid}
                             </span>
                          ) : (
                            <span className="text-[10px] font-bold text-[#D9D9D9] uppercase tracking-widest">Unassigned</span>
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
                              <button className="text-[9px] font-bold uppercase tracking-widest text-[#4680FF] hover:bg-white px-3 py-2 border border-transparent hover:border-[#4680FF] transition-all">
                                HISTORY
                              </button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
           <Card className="p-8 border-none shadow-sm relative overflow-hidden group">
              <div className="relative z-10 space-y-8">
                 <div className="flex items-center justify-between">
                    <div className="w-10 h-10 bg-[#F0F4FF] text-[#4680FF] rounded-xl flex items-center justify-center">
                       <CreditCard size={20} />
                    </div>
                    <span className="text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626]">Identity Hub</span>
                 </div>

                 {activeUser ? (
                   <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                      <div className="p-4 bg-[#F8F9FA] rounded-2xl border border-[#F0F0F0]">
                         <p className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest mb-1">Subject Profile</p>
                         <p className="text-sm font-bold font-sans text-[#262626] uppercase italic">{activeUser.full_name}</p>
                         <p className="text-[10px] font-bold text-[#8C8C8C] mt-1">{activeUser.employee_code || activeUser.id} • {activeUser.role?.role_name}</p>
                      </div>

                      <div className="space-y-6">
                         <div className="space-y-3">
                           <label className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest ml-1">Current Token UID</label>
                           <div className="w-full h-12 flex items-center justify-center bg-[#F8F9FA] rounded-xl text-sm font-bold font-sans text-[#BFBFBF] font-mono uppercase border border-dashed border-[#F0F0F0]">
                              {activeUser.activeRfid || 'NO ACTIVE TOKEN'}
                           </div>
                         </div>
                         
                         <div className="grid grid-cols-1 gap-3">
                            <button 
                              onClick={() => setIsAssignModalOpen(true)}
                              className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-md shadow-blue-100 flex items-center justify-center space-x-2"
                            >
                               <CreditCard size={14} />
                               <span>Provision RFID</span>
                            </button>
                            {activeUser.activeRfid && (
                               <button 
                                 onClick={() => setIsRevokeModalOpen(true)}
                                 className="w-full h-12 bg-white text-red-500 border-2 border-red-50 hover:bg-red-50 font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center space-x-2"
                               >
                                  <ShieldX size={16} />
                                  <span>Revoke Access</span>
                               </button>
                            )}
                         </div>
                      </div>
                   </div>
                 ) : (
                   <div className="py-20 text-center space-y-4 border border-dashed border-[#F0F0F0] rounded-3xl">
                      <Users size={24} className="mx-auto text-[#D9D9D9]" />
                      <p className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Identify Subject<br/>to Manage Credentials</p>
                   </div>
                 )}
              </div>
           </Card>

           <Card className="p-6 bg-amber-50/30 border-amber-100 flex items-start space-x-4">
              <AlertCircle size={20} className="text-amber-500 shrink-0" />
              <div>
                 <p className="text-[10px] font-bold font-sans text-amber-600 uppercase tracking-widest mb-1">Security Notice</p>
                 <p className="text-[9px] font-bold text-amber-800 leading-relaxed uppercase tracking-tight">
                   Revoking access will immediately blacklist the hardware token across all SAMS IoT nodes. This action is tracked as an investigation event.
                 </p>
              </div>
           </Card>
        </div>
      </div>

      {/* Assign RFID Modal */}
      <Modal isOpen={isAssignModalOpen} onClose={() => setIsAssignModalOpen(false)} title="Provision Hardware Token">
         <div className="p-8 space-y-8 text-center">
            <div className="w-20 h-20 bg-blue-50 text-[#4680FF] rounded-none flex items-center justify-center mx-auto border-4 border-blue-100 shadow-xl shadow-blue-900/5 transition-transform hover:scale-105 duration-500">
               <CreditCard size={40} />
            </div>

            <div className="space-y-2">
               <h3 className="text-xl font-bold text-[#262626] uppercase italic tracking-tight">Assign RFID Credential</h3>
               <p className="text-[12px] text-[#8C8C8C] px-4 leading-relaxed font-medium"> Provisioning a new token will automatically deactivate any previously active hardware for <span className="text-[#4680FF] font-bold">{activeUser?.full_name}</span>.</p>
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
                  <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 h-14 border border-[#F0F0F0] text-[10px] font-bold uppercase tracking-widest text-[#BFBFBF] hover:text-[#262626] hover:bg-[#F8F9FA] transition-all">Cancel</button>
                  <button 
                    onClick={handleAssignRfid}
                    disabled={isAssigning || !rfidInput.trim()}
                    className="flex-1 h-14 bg-[#4680FF] text-white font-bold uppercase tracking-widest text-[10px] shadow-xl shadow-blue-500/20 hover:bg-[#004AEB] transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                     {isAssigning ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                     <span>{isAssigning ? 'Synchronizing...' : 'Authorize Provision'}</span>
                  </button>
               </div>
            </div>
         </div>
      </Modal>

      {/* Revocation Confirmation Modal */}
      <Modal
        isOpen={isRevokeModalOpen}
        onClose={() => setIsRevokeModalOpen(false)}
        title="Emergency Access Revocation"
      >
         <div className="p-8 text-center space-y-8">
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-none border-4 border-red-100 flex items-center justify-center mx-auto shadow-xl shadow-red-900/5">
               <UserMinus size={40} />
            </div>
            
            <div className="space-y-2">
               <h3 className="text-xl font-bold font-sans text-[#262626] uppercase italic">Confirm Revocation?</h3>
               <p className="text-xs font-medium text-[#8C8C8C] px-6">
                 You are about to immediately terminate all access privileges for <span className="font-bold font-sans text-[#262626]">{activeUser?.full_name}</span>. The associated RFID token <span className="font-mono text-red-500">{activeUser?.activeRfid}</span> will be blacklisted globally.
               </p>
            </div>

            <div className="space-y-3">
               <button 
                 onClick={handleRevoke}
                 className="w-full h-14 bg-red-600 text-white rounded-none font-bold font-sans uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all border-b-4 border-red-800"
               >
                  Authorize Immediated Revocation
               </button>
               <button 
                 onClick={() => setIsRevokeModalOpen(false)}
                 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest hover:text-[#262626] transition-colors"
               >
                  Cancel Action
               </button>
            </div>
         </div>
      </Modal>
    </div>
  );
}
