'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Mail, Lock, ChevronRight, Grid } from 'lucide-react';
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
        setError('Hết thời gian đăng nhập, đăng nhập lại nếu hệ thống treo không tác động');
        // Remove the parameter from the URL to prevent showing it again on refresh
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
      setError(err.response?.data?.message || 'Invalid credentials. Access Denied.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F0F4FF] p-6 lg:p-10">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
         <div className="absolute top-[-10%] left-[-5%] w-[400px] h-[400px] bg-[#4680FF]/5 rounded-full blur-[80px]" />
         <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-[#4680FF]/5 rounded-full blur-[80px]" />
      </div>

      <div className="w-full max-w-[440px] animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="bg-white rounded-none shadow-[0_12px_40px_rgba(70,128,255,0.08)] border border-[#F0F0F0] p-10 lg:p-14 space-y-10">
          {/* Logo & Header */}
          <div className="text-center space-y-4">
             <div className="inline-flex items-center justify-center w-16 h-16 bg-[#4680FF] rounded-none shadow-lg shadow-[#4680FF]/25 mb-4">
                <Grid className="text-white w-8 h-8" />
             </div>
             <h1 className="text-3xl font-bold font-sans tracking-tight text-[#262626]">Login to SAMS</h1>
             <p className="text-[#8C8C8C] font-semibold text-xs uppercase tracking-widest">Secure Access Hub • v2.0</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-100 p-4 rounded-none text-red-500 text-xs font-bold uppercase tracking-widest flex items-center space-x-3">
                 <ShieldCheck size={16} />
                 <span>{error}</span>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#BFBFBF] group-focus-within:text-[#4680FF] transition-colors">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-4 bg-[#F8F9FA] border border-transparent rounded-none text-sm font-bold text-[#262626] placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/10 focus:border-[#4680FF]/20 transition-all outline-none"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.2em] ml-1">Password</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#BFBFBF] group-focus-within:text-[#4680FF] transition-colors">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-4 bg-[#F8F9FA] border border-transparent rounded-none text-sm font-bold text-[#262626] placeholder-[#BFBFBF] focus:bg-white focus:ring-4 focus:ring-[#4680FF]/10 focus:border-[#4680FF]/20 transition-all outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`group w-full h-14 rounded-none font-bold font-sans uppercase text-[11px] tracking-[0.2em] transition-all transform active:scale-95 shadow-lg ${
                isLoading 
                  ? 'bg-blue-400 cursor-not-allowed text-white' 
                  : 'bg-[#4680FF] text-white hover:bg-[#004AEB] shadow-[#4680FF]/20'
              } flex items-center justify-center space-x-3`}
            >
              {isLoading ? (
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <>
                  <span>Authenticate</span>
                  <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="pt-8 text-center space-y-3">
             <div className="flex items-center justify-center space-x-4">
                <Link href="/forgot-password" className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest hover:text-[#4680FF] transition-colors">Quên mật khẩu?</Link>
                <div className="w-1 h-1 bg-[#F0F0F0] rounded-full" />
                <a href="#" className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest hover:text-[#4680FF] transition-colors">Request Access</a>
             </div>
             <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-[0.3em]">
                SAMS Unified • Corporate Governance
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
