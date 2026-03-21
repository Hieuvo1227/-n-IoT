"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, Calendar, MapPin, User, Clock, Download, Share2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';

function GuestAccessCard() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  if (!token) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck size={32} />
          </div>
          <h1 className="text-xl font-bold text-[#262626]">Invalid Access Token</h1>
          <p className="text-sm text-[#8C8C8C]">The link you followed is invalid or has expired. Please contact your host for a new invitation.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Brand/Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 text-[#4680FF] font-black text-2xl tracking-tighter">
            <div className="w-8 h-8 bg-[#4680FF] text-white flex items-center justify-center rounded-lg">S</div>
            <span>SAMS</span>
          </div>
          <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-[0.3em]">Smart Access E-Ticket</p>
        </div>

        {/* The Card */}
        <Card className="overflow-hidden border-none shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-2 bg-[#4680FF]" />
          
          <div className="p-8 space-y-8">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-black text-[#262626] uppercase tracking-tight">Digital Access Pass</h2>
              <p className="text-xs font-bold text-[#8C8C8C] uppercase tracking-widest">Guest Authorization</p>
            </div>

            {/* QR Code Section */}
            <div className="flex justify-center">
              <div className="p-4 bg-white border-4 border-[#F0F4FF] rounded-3xl shadow-inner">
                <QRCodeSVG 
                  value={token} 
                  size={200}
                  level="H"
                  includeMargin={false}
                  imageSettings={{
                    src: "/logo-icon.png", // Ensure you have a small logo icon in public
                    x: undefined,
                    y: undefined,
                     height: 40,
                     width: 40,
                     excavate: true,
                  }}
                />
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-[#F0F0F0]">
              <div className="space-y-1">
                <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest flex items-center">
                  <User size={10} className="mr-1" /> Destination
                </p>
                <p className="text-xs font-black text-[#262626]">SAMS Building HQ</p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest flex items-center justify-end">
                  <Clock size={10} className="mr-1" /> Valid Until
                </p>
                <p className="text-xs font-black text-[#4680FF]">Check Email</p>
              </div>
            </div>
          </div>

          {/* Footer of the Card */}
          <div className="bg-[#262626] p-4 flex items-center justify-between text-white">
             <div className="flex items-center space-x-2">
                <ShieldCheck size={16} className="text-[#4680FF]" />
                <span className="text-[9px] font-bold uppercase tracking-widest">Verified by SAMS Security</span>
             </div>
             <div className="h-4 w-[1px] bg-white/20" />
             <div className="text-[9px] font-mono opacity-50">#GUEST-PASS-2026</div>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button className="flex-1 h-14 bg-white border border-[#E1E8ED] rounded-xl flex items-center justify-center space-x-2 font-bold text-sm text-[#262626] hover:bg-gray-50 transition-all">
            <Download size={18} />
            <span>Save Image</span>
          </button>
          <button className="h-14 w-14 bg-white border border-[#E1E8ED] rounded-xl flex items-center justify-center text-[#262626] hover:bg-gray-50 transition-all">
            <Share2 size={18} />
          </button>
        </div>

        <p className="text-center text-[10px] text-[#BFBFBF] leading-relaxed px-8">
          Vui lòng đưa mã QR này lại gần đầu đọc tại cổng vào. <br/>
          Không chia sẻ mã này với bất kỳ ai để đảm bảo an ninh.
        </p>
      </div>
    </div>
  );
}

export default function GuestAccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading E-Ticket...</div>}>
      <GuestAccessCard />
    </Suspense>
  );
}
