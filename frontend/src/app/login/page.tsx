'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, Mail, Lock, ChevronRight } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { useAuth } from '@/modules/auth/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('reason') === 'timeout') {
        setError('Hết thời gian đăng nhập, vui lòng thực hiện xác thực lại.');
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await apiClient.post('/auth/login', { 
        email: email.trim(), 
        password 
      });
      const { access_token } = response.data;
      
      login(access_token);
      router.push('/');
    } catch (err: any) {
      console.error('Login failed', err);
      setError(err.response?.data?.message || 'Thông tin xác thực không chính xác. Truy cập bị từ chối.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFF] relative overflow-hidden p-6">
      {/* Soft Bright Background Effects */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-[#4680FF]/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[100px]" />
        
        {/* Modern geometric pattern */}
        <div className="absolute inset-0 opacity-[0.02] grayscale" style={{ backgroundImage: 'radial-gradient(#4680FF 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      </div>

      <div className="w-full max-w-[460px] animate-in fade-in slide-in-from-bottom-8 duration-800">
        {/* Login Card - Clean White Design */}
        <div className="bg-white border border-[#E1E8ED] shadow-[0_24px_80px_rgba(70,128,255,0.06)] rounded-2xl p-8 lg:p-12 relative overflow-hidden">
          {/* Brand Accent at top */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-[#4680FF]" />
          
          {/* Logo & Header */}
          <div className="text-center mb-10">
             <div className="inline-block relative mb-6">
                <Image 
                  src="/pictures/logo1.png" 
                  alt="SAMS Logo" 
                  width={80} 
                  height={80} 
                  className="mx-auto object-contain"
                  style={{ width: 'auto', height: 'auto' }}
                  priority 
                />
             </div>
             <h1 className="text-3xl font-bold text-[#262626] tracking-tight mb-2 uppercase italic">
                SAMS Portal
             </h1>
             <p className="text-[#8C8C8C] font-bold text-[10px] uppercase tracking-[0.4em]">
                Trung tâm Kiểm soát Bảo mật
             </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-100 p-4 rounded-xl text-red-500 text-xs font-bold uppercase tracking-widest flex items-center space-x-3">
                 <ShieldCheck size={18} />
                 <span>{error}</span>
              </div>
            )}

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-[0.3em] ml-1">Địa chỉ Email</label>
                <div className="relative group/input">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#BFBFBF] group-focus-within/input:text-[#4680FF] transition-colors">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-xl text-sm font-bold text-[#262626] placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/5 focus:border-[#4680FF]/30 transition-all outline-none"
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-[0.3em]">Mật khẩu</label>
                  <Link href="/forgot-password" className="text-[9px] font-bold text-[#4680FF] hover:underline uppercase tracking-widest transition-colors">Quên mật khẩu?</Link>
                </div>
                <div className="relative group/input">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#BFBFBF] group-focus-within/input:text-[#4680FF] transition-colors">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-[#F8F9FA] border border-[#F0F0F0] rounded-xl text-sm font-bold text-[#262626] placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/5 focus:border-[#4680FF]/30 transition-all outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`group w-full h-14 rounded-xl font-bold font-sans uppercase text-[11px] tracking-[0.3em] transition-all transform active:scale-95 shadow-lg shadow-[#4680FF]/10 ${
                isLoading 
                  ? 'bg-blue-400 cursor-not-allowed text-white' 
                  : 'bg-[#4680FF] text-white hover:bg-[#004AEB]'
              } flex items-center justify-center space-x-3`}
            >
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Đang xử lý...</span>
                </div>
              ) : (
                <>
                  <span>Xác thực truy cập</span>
                  <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-[#F8F9FA] text-center">
             <div className="flex flex-col space-y-3">
                <Link href="/access-request" className="text-[10px] font-bold text-[#4680FF] hover:text-[#004AEB] uppercase tracking-widest transition-colors font-sans decoration-dotted underline underline-offset-4">
                  Yêu cầu quyền truy cập cơ sở
                </Link>
                <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-[0.4em]">
                   SAMS Unified Security Protocol v2.5
                </p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
