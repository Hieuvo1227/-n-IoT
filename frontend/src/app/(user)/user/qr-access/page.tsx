'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { QrCode, RefreshCw, ShieldCheck, Zap, ArrowLeft, ShieldAlert, Loader2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useAuth } from '@/modules/auth/AuthContext';
import { QRCodeSVG } from 'qrcode.react';
import apiClient from '@/lib/api-client';
import Link from 'next/link';

export default function QRAccessPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [timeLeft, setTimeLeft] = useState(30);
  const [qrValue, setQrValue] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNewToken = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/auth/qr-token');
      setQrValue(response.data.token);
      setTimeLeft(30);
    } catch (err: any) {
      setError('Failed to sync security credentials.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNewToken();
  }, [fetchNewToken]);

  useEffect(() => {
    if (timeLeft <= 0) {
      fetchNewToken();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, fetchNewToken]);

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-10">
      <PageHeader 
        title={t('qr_access' as any) || "Ví QR Bảo mật"}
        description="Mã định danh truy cập cao cấp tạm thời. Có hiệu lực cho tất cả các vùng vật lý được ủy quyền."
        portalName="CỔNG NGƯỜI DÙNG"
      >
         <Link href="/user/dashboard" className="h-12 w-12 bg-[#F8F9FA] rounded-none text-[#8C8C8C] hover:text-[#262626] transition-all flex items-center justify-center border border-[#F0F0F0]">
            <ArrowLeft size={20} />
         </Link>
      </PageHeader>

      <Card className="p-10 text-center space-y-10 relative overflow-hidden group">
         <div className="absolute inset-x-0 top-0 h-1 bg-[#F0F0F0]">
            <div 
              className={`h-full bg-[#4680FF] transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(70,128,255,0.5)] ${timeLeft < 5 ? 'bg-red-500 shadow-red-500/50' : ''}`} 
              style={{ width: `${(timeLeft / 30) * 100}%` }} 
            />
         </div>

         <div className="space-y-2">
            <div className="flex items-center justify-center space-x-2 text-[#4680FF]">
               <ShieldCheck size={16} />
               <span className="text-[10px] font-bold font-sans uppercase tracking-[0.3em]">Encrypted Token</span>
            </div>
            <p className="text-xs font-bold text-[#8C8C8C] uppercase tracking-tight">Sử dụng cho: {user?.full_name || 'Người dùng'}</p>
         </div>

         <div className="relative mx-auto w-64 h-64 bg-white p-4 rounded-none shadow-2xl shadow-[#4680FF]/10 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#F8F9FA] rounded-none flex items-center justify-center border-2 border-dashed border-[#F0F0F0]">
              {isLoading && !qrValue ? (
                <Loader2 className="animate-spin text-[#4680FF]" size={48} />
              ) : qrValue ? (
                <div className="p-4 bg-white rounded-none shadow-inner relative">
                  <QRCodeSVG 
                    value={qrValue} 
                    size={180} 
                    level="H"
                    includeMargin={false}
                    imageSettings={{
                      src: "/logo-mini.png",
                      x: undefined,
                      y: undefined,
                      height: 24,
                      width: 24,
                      excavate: true,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                     <Zap size={48} className="text-[#4680FF]" />
                  </div>
                </div>
              ) : (
                <div className="text-red-500 flex flex-col items-center">
                  <ShieldAlert size={48} className="mb-2" />
                  <span className="text-[10px] font-bold uppercase">Sync Failed</span>
                </div>
              )}
            </div>
         </div>

         <div className="space-y-4">
            <div className="flex items-center justify-center space-x-3">
               <div className={`w-10 h-10 rounded-none flex items-center justify-center font-bold font-sans transition-colors ${timeLeft < 5 ? 'bg-red-50 text-red-600' : 'bg-[#F0F4FF] text-[#4680FF]'}`}>
                  {timeLeft}s
               </div>
               <p className="text-[10px] font-bold font-sans text-[#262626] uppercase tracking-widest">Tự động làm mới Certificate</p>
            </div>
            
            <button 
              onClick={fetchNewToken}
              disabled={isLoading}
              className="px-6 py-3 bg-[#F8F9FA] border border-[#F0F0F0] rounded-none text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest hover:text-[#4680FF] hover:border-[#4680FF] transition-all flex items-center justify-center space-x-2 mx-auto disabled:opacity-50"
            >
               <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
               <span>{isLoading ? 'SYNCING...' : 'MANUAL REFRESH'}</span>
            </button>
         </div>
      </Card>

      <Card className="p-6 bg-[#4680FF] text-white space-y-4">
         <div className="flex items-center space-x-3">
            <ShieldAlert size={20} className="text-white/80" />
            <h3 className="text-xs font-bold font-sans uppercase tracking-widest">Protocol Usage</h3>
         </div>
         <p className="text-[10px] font-bold leading-relaxed text-blue-50">
           Mã QR này chứa các băm mật mã ngắn hạn. Trình diện hình ảnh này trước bất kỳ đầu đọc quang học nào trên thiết bị SAMS để được cấp quyền ngay lập tức.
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
