'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users, UserPlus, Search, CreditCard, ChevronRight, Filter, BadgeCheck, ShieldEllipsis, ShieldCheck, ShieldX, UserMinus, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function HRUsersPage() {
  const { t } = useTranslation();
  const [activeUser, setActiveUser] = useState<any>(null);
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);

  const users = [
    { id: '1', name: 'Nguyễn Văn A', code: 'EMP102', role: 'Engineering', rfid: '88-A2-44-C1', status: 'ACTIVE' },
    { id: '2', name: 'Trần Thị B', code: 'EMP304', role: 'Executive', rfid: null, status: 'ACTIVE' },
    { id: '3', name: 'Lê Văn C', code: 'EMP098', role: 'Support', rfid: 'B1-F2-33-E9', status: 'SUSPENDED' },
  ];

  const handleRevoke = () => {
    // API call to revoke
    setIsRevokeModalOpen(false);
    setActiveUser({ ...activeUser, status: 'SUSPENDED' });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('personnel' as any) || "Personnel Directory"}
        description="Unified identity management. Provision hardware credentials and analyze subject activity."
        portalName="HR"
      >
        <div className="flex items-center space-x-4">
           <button className="h-12 border border-[#F0F0F0] text-[#8C8C8C] hover:text-[#262626] font-bold font-sans uppercase text-[10px] tracking-widest px-6 rounded-none transition-all flex items-center space-x-2">
             <RefreshCw size={16} />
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
          <Card className="p-0 border-none shadow-sm">
            <div className="p-6 border-b border-[#F0F0F0] flex items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm group">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF] group-focus-within:text-[#4680FF] transition-colors" />
                <input 
                  type="text" 
                  placeholder="Identify by name or ID..." 
                  className="w-full pl-11 pr-4 py-3 bg-[#F8F9FA] border-none rounded-xl text-sm font-bold placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/5 transition-all outline-none"
                />
              </div>
              <button className="flex items-center space-x-2 px-4 py-3 border border-[#F0F0F0] rounded-xl text-[10px] font-bold font-sans uppercase tracking-widest text-[#8C8C8C] hover:bg-[#F8F9FA] transition-all">
                 <Filter size={14} />
                 <span>Filter Segments</span>
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#F8F9FA]">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Personnel Label</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Access Role</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Status</th>
                    <th className="px-8 py-5 text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Token UID</th>
                    <th className="px-8 py-5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F9FA]">
                  {users.map(user => (
                    <tr 
                      key={user.id} 
                      className={`group hover:bg-[#F0F4FF]/30 cursor-pointer transition-all ${activeUser?.id === user.id ? 'bg-[#F0F4FF]' : ''}`}
                      onClick={() => setActiveUser(user)}
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center space-x-4">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold font-sans text-xs transition-transform ${activeUser?.id === user.id ? 'bg-[#4680FF] text-white scale-105 shadow-md shadow-blue-100' : 'bg-[#F8F9FA] text-[#BFBFBF]'}`}>
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-[#262626] text-sm">{user.name}</p>
                            <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest mt-0.5">{user.code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                         <div className="flex items-center space-x-2 text-[#8C8C8C]">
                            <ShieldEllipsis size={14} className="text-[#4680FF]" />
                            <span className="text-[11px] font-bold uppercase tracking-tight">{user.role}</span>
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
                        {user.rfid ? (
                           <span className="inline-flex px-3 py-1 bg-white text-[#4680FF] rounded-lg text-[10px] font-bold font-sans uppercase tracking-widest border border-[#F0F0F0]">
                             {user.rfid}
                           </span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#D9D9D9] uppercase tracking-widest">Unassigned</span>
                        )}
                      </td>
                      <td className="px-8 py-5 text-right">
                        <Link href={`/hr/users/${user.id}`}>
                          <button className="text-[10px] font-bold uppercase tracking-widest text-[#4680FF] hover:bg-[#F0F4FF] px-4 py-2 transition-colors">
                            CHI TIẾT / LỊCH SỬ
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))}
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
                    <span className="text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626]">Credential Management</span>
                 </div>

                 {activeUser ? (
                   <div className="space-y-8">
                      <div className="p-4 bg-[#F8F9FA] rounded-2xl border border-[#F0F0F0]">
                         <p className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest mb-1">Subject Profile</p>
                         <p className="text-sm font-bold font-sans text-[#262626] uppercase italic">{activeUser.name}</p>
                         <p className="text-[10px] font-bold text-[#8C8C8C] mt-1">{activeUser.code} • {activeUser.role}</p>
                      </div>

                      <div className="space-y-6">
                         <div className="space-y-3">
                           <label className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest ml-1">Re-Provision UID</label>
                           <input 
                             type="text" 
                             placeholder="XX:XX:XX:XX" 
                             value={activeUser.rfid || ''}
                             readOnly
                             className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-xl text-sm font-bold font-sans text-[#BFBFBF] font-mono uppercase text-center"
                           />
                         </div>
                         
                         <div className="grid grid-cols-1 gap-3">
                            <button className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all shadow-md shadow-blue-100">
                               Update Token
                            </button>
                            <button 
                              onClick={() => setIsRevokeModalOpen(true)}
                              className="w-full h-12 bg-white text-red-500 border-2 border-red-50 hover:bg-red-50 font-bold font-sans uppercase tracking-widest text-[10px] rounded-xl transition-all flex items-center justify-center space-x-2"
                            >
                               <ShieldX size={16} />
                               <span>Revoke Access</span>
                            </button>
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
                   Revoking access will immediately blacklist the hardware token across all SAMS IoT nodes. This action is irreversible without re-provisioning.
                 </p>
              </div>
           </Card>
        </div>
      </div>

      {/* Revocation Confirmation Modal */}
      <Modal
        isOpen={isRevokeModalOpen}
        onClose={() => setIsRevokeModalOpen(false)}
        title="Emergency Access Revocation"
      >
         <div className="p-8 text-center space-y-8">
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
               <UserMinus size={40} />
            </div>
            
            <div className="space-y-2">
               <h3 className="text-xl font-bold font-sans text-[#262626] uppercase italic">Confirm Revocation?</h3>
               <p className="text-xs font-medium text-[#8C8C8C] px-6">
                 You are about to immediately terminate all access privileges for <span className="font-bold font-sans text-[#262626]">{activeUser?.name}</span>. The associated RFID token will be blacklisted globally.
               </p>
            </div>

            <div className="space-y-3">
               <button 
                 onClick={handleRevoke}
                 className="w-full h-14 bg-red-600 text-white rounded-2xl font-bold font-sans uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all"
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
