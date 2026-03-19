'use client';

import React, { useState, useEffect } from 'react';
import { QrCode, RefreshCw, Clock, ShieldCheck, Zap, ArrowLeft, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { DashboardHero } from '@/components/shared/DashboardHero';
import Link from 'next/link';

export default function QRAccessPage() {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(30);
  const [qrValue, setQrValue] = useState('SAMS-JWT-USER-TEMP-TOKEN-' + Math.random().toString(36).substring(7));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setQrValue('SAMS-JWT-USER-TEMP-TOKEN-' + Math.random().toString(36).substring(7));
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-10">
      <PageHeader 
        title={t('qr_access' as any) || "Secure QR Wallet"}
        description="Temporary high-security access credential. Valid for all authorized physical zones."
        portalName="USER PORTAL"
      >
         <Link href="/user/dashboard" className="h-12 w-12 bg-[#F8F9FA] rounded-none text-[#8C8C8C] hover:text-[#262626] transition-all flex items-center justify-center border border-[#F0F0F0]">
            <ArrowLeft size={20} />
         </Link>
      </PageHeader>

      <Card className="p-10 text-center space-y-10 relative overflow-hidden group">
         <div className="absolute inset-x-0 top-0 h-1 bg-[#F0F0F0]">
            <div 
              className="h-full bg-[#4680FF] transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(70,128,255,0.5)]" 
              style={{ width: `${(timeLeft / 30) * 100}%` }} 
            />
         </div>

         <div className="space-y-2">
            <div className="flex items-center justify-center space-x-2 text-[#4680FF]">
               <ShieldCheck size={16} />
               <span className="text-[10px] font-bold font-sans uppercase tracking-[0.3em]">Encrypted Token</span>
            </div>
            <p className="text-xs font-bold text-[#8C8C8C] uppercase tracking-tight">Authorized for Zone A & B Access</p>
         </div>

         <div className="relative mx-auto w-64 h-64 bg-white p-4 rounded-none shadow-2xl shadow-[#4680FF]/10 group-hover:scale-105 transition-transform">
            {/* Mock QR placeholder - In real app, use qrcode.react */}
            <div className="w-full h-full bg-[#F8F9FA] rounded-none flex items-center justify-center border-2 border-dashed border-[#F0F0F0]">
               <div className="p-4 bg-white rounded-none shadow-inner relative">
                  <QrCode size={180} className="text-[#262626]" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-10">
                     <Zap size={48} className="text-[#4680FF]" />
                  </div>
               </div>
            </div>
         </div>

         <div className="space-y-4">
            <div className="flex items-center justify-center space-x-3">
               <div className="w-10 h-10 bg-[#F0F4FF] text-[#4680FF] rounded-none flex items-center justify-center font-bold font-sans">
                  {timeLeft}s
               </div>
               <p className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-widest">Token Refresh in Progress</p>
            </div>
            
            <button 
              onClick={() => { setTimeLeft(30); setQrValue('MANUAL-REFRESH-' + Math.random()); }}
              className="px-6 py-3 bg-[#F8F9FA] border border-[#F0F0F0] rounded-none text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest hover:text-[#4680FF] hover:border-[#4680FF] transition-all flex items-center justify-center space-x-2 mx-auto"
            >
               <RefreshCw size={14} />
               <span>Manual Refresh</span>
            </button>
         </div>
      </Card>

      <Card className="p-6 bg-[#4680FF] text-white space-y-4">
         <div className="flex items-center space-x-3">
            <ShieldAlert size={20} className="text-white/80" />
            <h3 className="text-xs font-bold font-sans uppercase tracking-widest">Protocol Usage</h3>
         </div>
         <p className="text-[10px] font-bold leading-relaxed text-blue-50">
           This QR code contains short-lived cryptographic assertions. Present this image to any SAMS enabled optical scanner for immediate authorization.
         </p>
      </Card>

      <div className="text-center">
         <p className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">
           Neural Access Engine v2.4 • System Synchronized
         </p>
      </div>
    </div>
  );
}
