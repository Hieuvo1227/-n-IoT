'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, CheckCircle2, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import apiClient from '@/lib/api-client';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const strength = (() => {
    if (password.length === 0) return 0;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  })();

  const strengthLabel = ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][strength];
  const strengthColor = ['', 'bg-red-500', 'bg-amber-400', 'bg-blue-400', 'bg-emerald-500'][strength];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setError('Mật khẩu xác nhận không khớp.'); return; }
    if (password.length < 8) { setError('Mật khẩu phải có ít nhất 8 ký tự.'); return; }

    try {
      setLoading(true);
      setError('');
      await apiClient.post('/auth/reset-password', { token, password });
      setSuccess(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="text-center space-y-4 p-10">
        <AlertTriangle size={40} className="text-amber-400 mx-auto" />
        <p className="font-bold text-[#262626] uppercase tracking-widest text-sm">Link không hợp lệ</p>
        <Link href="/forgot-password" className="text-[#4680FF] text-sm font-bold underline">Yêu cầu link mới</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F0F4FF] to-white flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center space-x-3 mb-10">
          <div className="w-10 h-10 bg-[#4680FF] flex items-center justify-center">
            <ShieldCheck size={20} className="text-white" />
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.3em] text-[#8C8C8C] uppercase">Truy cập Thông minh</p>
            <p className="text-sm font-bold text-[#262626] tracking-widest uppercase">SAMS</p>
          </div>
        </div>

        <div className="bg-white shadow-2xl shadow-blue-100/50 p-10 rounded-none border border-[#F0F0F0]">
          {success ? (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-50 rounded-none flex items-center justify-center mx-auto border-4 border-emerald-100">
                <CheckCircle2 size={32} className="text-emerald-500" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-[#262626] uppercase tracking-tight">Mật khẩu đã cập nhật!</h2>
                <p className="text-[13px] text-[#8C8C8C]">Bạn sẽ được chuyển về trang đăng nhập trong giây lát...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 bg-[#F0F4FF] flex items-center justify-center">
                    <Lock size={16} className="text-[#4680FF]" />
                  </div>
                  <h2 className="text-lg font-bold text-[#262626] uppercase tracking-widest">Đặt lại mật khẩu</h2>
                </div>
                <p className="text-[12px] text-[#8C8C8C]">Nhập mật khẩu mới của bạn bên dưới.</p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Mật khẩu mới</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    required
                    className="w-full pl-12 pr-12 py-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-2 focus:ring-[#4680FF]/20 outline-none transition-all"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#BFBFBF] hover:text-[#262626]">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {password && (
                  <div className="flex items-center space-x-2 mt-2">
                    <div className="flex-1 flex space-x-1">
                      {[1,2,3,4].map(i => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= strength ? strengthColor : 'bg-[#F0F0F0]'}`} />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-[#8C8C8C] uppercase">{strengthLabel}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Xác nhận mật khẩu</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
                  <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    required
                    className={`w-full pl-12 pr-4 py-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-2 outline-none transition-all ${confirm && confirm !== password ? 'ring-2 ring-red-400/30' : 'focus:ring-[#4680FF]/20'}`}
                  />
                </div>
              </div>

              {error && <p className="text-[11px] text-red-500 font-bold">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold uppercase tracking-widest text-[11px] transition-all flex items-center justify-center space-x-2 disabled:opacity-60"
              >
                {loading ? <><Loader2 size={16} className="animate-spin mr-2" />Đang xử lý...</> : 'Xác nhận đặt lại mật khẩu'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-[#4680FF]" size={32} /></div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
