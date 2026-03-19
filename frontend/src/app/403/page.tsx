'use client';

import React from 'react';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/shared/Button';

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8 animate-in zoom-in duration-300">
        <div className="relative inline-block">
          <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto relative z-10">
            <ShieldAlert size={48} className="text-red-600" />
          </div>
          <div className="absolute inset-0 bg-red-200 rounded-full animate-ping opacity-20 scale-150"></div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-4xl font-bold font-sans text-gray-900 tracking-tight uppercase italic">Access Denied</h1>
          <p className="text-gray-500 font-medium">Bạn không có quyền truy cập vào phân hệ này. Hành động đã được ghi lại trong nhật ký an ninh.</p>
        </div>

        <div className="pt-4 space-y-4">
          <Button 
            className="w-full bg-black hover:bg-gray-800 h-12 font-bold uppercase tracking-widest text-xs"
            onClick={() => window.history.back()}
          >
            <ArrowLeft size={16} className="mr-2" />
            Quay lại trang trước
          </Button>
          <Button 
            variant="ghost" 
            className="text-gray-400 font-bold uppercase tracking-widest text-[10px]"
            onClick={() => window.location.href = '/login'}
          >
            Đăng nhập bằng tài khoản khác
          </Button>
        </div>
      </div>
    </div>
  );
}
