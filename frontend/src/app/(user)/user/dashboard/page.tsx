'use client';

import React, { useState } from 'react';
import { History, CheckCircle2, XCircle, ArrowRight, MapPin, Key, TrendingUp, BadgeCheck, QrCode, ShieldAlert, ShieldX, UserMinus } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useAuth } from '@/modules/auth/AuthContext';
import { Modal } from '@/components/shared/Modal';
import Link from 'next/link';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [isLostCardModalOpen, setIsLostCardModalOpen] = useState(false);
  const [cardStatus, setCardStatus] = useState<'ACTIVE' | 'LOST'>('ACTIVE');

  const logs = [
    { id: '1', time: '08:12', date: 'Today', zone: 'Primary Gate', status: 'SUCCESS' },
    { id: '2', time: '12:05', date: 'Today', zone: 'Primary Gate', status: 'SUCCESS' },
    { id: '3', time: '13:15', date: 'Today', zone: 'Primary Gate', status: 'SUCCESS' },
    { id: '4', time: '18:30', date: 'Yesterday', zone: 'Primary Gate', status: 'SUCCESS' },
    { id: '5', time: '21:15', date: '15/03/2026', zone: 'Vault Zone', status: 'DENIED' },
  ];

  const stats = [
    { label: 'Verified Entries', value: '24', icon: <CheckCircle2 size={18} />, color: 'text-green-500' },
    { label: 'Access Exceptions', value: '01', icon: <XCircle size={18} />, color: 'text-red-500' },
  ];

  const handleReportLost = () => {
     setCardStatus('LOST');
     setIsLostCardModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={user?.full_name?.split(' ')[0] ? `${t('welcome_back' as any)}, ${user?.full_name?.split(' ')[0]}` : t('dashboard' as any)}
        description="Personal access portal. Manage your credentials and monitor your authorization history."
        portalName="USER PORTAL"
      >
        <Link href="/user/qr-access" className="flex items-center space-x-3 h-12 bg-[#4680FF] text-white px-8 rounded-none shadow-lg shadow-blue-500/20 hover:bg-[#004AEB] transition-all">
           <QrCode size={18} />
           <span className="text-[10px] font-bold font-sans uppercase tracking-[0.2em]">Open Dynamic QR</span>
        </Link>
      </PageHeader>

      {/* Stats & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <Card key={idx} className="hover:border-[#4680FF]/30 transition-all group">
             <div className="flex items-center justify-between">
                <div className="space-y-4">
                   <div className={`w-10 h-10 bg-[#F0F4FF] rounded-none flex items-center justify-center transition-transform group-hover:scale-110 ${stat.color}`}>
                      {stat.icon}
                   </div>
                   <div>
                      <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{stat.label}</p>
                      <p className="text-3xl font-bold font-sans text-[#262626] tracking-tight mt-1">{stat.value}</p>
                   </div>
                </div>
                <div className="text-right">
                   <p className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-widest">Audit Ref</p>
                   <p className="text-[11px] font-bold text-[#BFBFBF] mt-1 italic">V2-A-{100 + idx}</p>
                </div>
             </div>
          </Card>
        ))}

        <Card className="bg-red-50/50 border-red-100/50 hover:bg-red-50 transition-all group cursor-pointer" onClick={() => setIsLostCardModalOpen(true)}>
           <div className="flex items-center justify-between h-full">
              <div className="space-y-4">
                 <div className={`w-10 h-10 rounded-none flex items-center justify-center transition-transform group-hover:scale-110 ${cardStatus === 'LOST' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-600'}`}>
                    <ShieldAlert size={18} />
                 </div>
                 <div>
                    <p className="text-[10px] font-bold font-sans text-red-400 uppercase tracking-widest leading-none">Emergency Action</p>
                    <p className="text-2xl font-bold font-sans text-[#262626] tracking-tight mt-1 italic">{cardStatus === 'LOST' ? 'CARD LOCKED' : 'REPORT LOST'}</p>
                 </div>
              </div>
              <div className="h-16 w-px bg-red-100" />
              <div className="flex items-center justify-center pr-2">
                 <ArrowRight size={20} className="text-red-300 group-hover:translate-x-1 transition-all" />
              </div>
           </div>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
           <div className="flex items-center space-x-3">
              <History size={16} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase tracking-[0.2em] italic">Personal Access Archive</h3>
           </div>
           <button className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-[0.2em] flex items-center group">
              Full History <ArrowRight size={12} className="ml-2 group-hover:translate-x-1 transition-transform" />
           </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {logs.map((log) => (
            <Card key={log.id} className="p-0 hover:border-[#4680FF]/10 transition-all cursor-pointer group">
               <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-6">
                     <div className={`w-12 h-12 rounded-none flex items-center justify-center transition-all ${log.status === 'SUCCESS' ? 'bg-[#F0F4FF] text-[#4680FF]' : 'bg-red-50 text-red-500'}`}>
                        <MapPin size={20} />
                     </div>
                     <div>
                        <h4 className="font-bold text-[#262626] text-sm italic">{log.zone}</h4>
                        <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest mt-0.5">{log.time} • {log.date}</p>
                     </div>
                  </div>
                  <div className={`flex items-center space-x-3 text-[10px] font-bold font-sans uppercase tracking-widest ${log.status === 'SUCCESS' ? 'text-green-500' : 'text-red-500'}`}>
                     <span>{log.status === 'SUCCESS' ? 'Authorized' : 'Denied'}</span>
                     {log.status === 'SUCCESS' ? <BadgeCheck size={18} /> : <XCircle size={18} />}
                  </div>
               </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Lost Card Modal */}
      <Modal 
        isOpen={isLostCardModalOpen} 
        onClose={() => setIsLostCardModalOpen(false)}
        title="Report Physical Token Loss"
      >
         <div className="p-8 text-center space-y-8">
            <div className="w-20 h-20 bg-red-50 text-red-600 rounded-none flex items-center justify-center mx-auto border-2 border-red-100">
               <UserMinus size={32} />
            </div>
            
            <div className="space-y-2">
               <h3 className="text-xl font-bold font-sans text-[#262626] uppercase italic underline decoration-red-500/30 decoration-4 underline-offset-8">Deactivate RFID Token?</h3>
               <p className="text-xs font-medium text-[#8C8C8C] px-6 leading-relaxed">
                 By confirming, your physical RFID card will be **instantly blacklisted** globally. You will need to visit the HR Enrollment Portal to provision a new credential.
               </p>
            </div>

            <div className="space-y-4">
               <div className="p-4 bg-red-50/50 rounded-none flex items-center space-x-3 text-left">
                  <ShieldAlert size={20} className="text-red-500 shrink-0" />
                  <p className="text-[9px] font-bold text-red-800 uppercase tracking-tight">
                    Emergency locking will NOT affect your Dynamic QR access. You can still enter authorized zones using the app.
                  </p>
               </div>
               
               <button 
                 onClick={handleReportLost}
                 className="w-full h-14 bg-red-600 text-white rounded-none font-bold font-sans uppercase tracking-widest text-[10px] shadow-xl shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95"
               >
                  Authorize Card Lock
               </button>
               <button 
                 onClick={() => setIsLostCardModalOpen(false)}
                 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest hover:text-[#262626] transition-colors"
               >
                  Abort Action
               </button>
            </div>
         </div>
      </Modal>
    </div>
  );
}
