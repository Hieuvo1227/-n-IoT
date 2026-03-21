'use client';

import React, { useState } from 'react';
import { Mail, KeyRound, ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import apiClient from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    try {
      setLoading(true);
      setError('');
      await apiClient.post('/auth/forgot-password', { email });
      setSuccess(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F0F4FF] to-white flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo area */}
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
                <h2 className="text-xl font-bold text-[#262626] uppercase tracking-tight">Email đã được gửi!</h2>
                <p className="text-[13px] text-[#8C8C8C] leading-relaxed">
                  Nếu email <strong>{email}</strong> tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.
                </p>
                <p className="text-[11px] text-[#BFBFBF] font-bold uppercase tracking-widest">Link có hiệu lực trong 15 phút.</p>
              </div>
              <Link
                href="/login"
                className="block w-full h-12 bg-[#4680FF] text-white font-bold uppercase tracking-widest text-[11px] flex items-center justify-center hover:bg-[#004AEB] transition-all"
              >
                Quay về Đăng nhập
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-2">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="w-8 h-8 bg-[#F0F4FF] flex items-center justify-center">
                    <KeyRound size={16} className="text-[#4680FF]" />
                  </div>
                  <h2 className="text-lg font-bold text-[#262626] uppercase tracking-widest">Quên mật khẩu</h2>
                </div>
                <p className="text-[12px] text-[#8C8C8C] leading-relaxed">
                  Nhập email tài khoản của bạn. Chúng tôi sẽ gửi link đặt lại mật khẩu có hiệu lực trong 15 phút.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@company.com"
                    required
                    className="w-full pl-12 pr-4 py-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-2 focus:ring-[#4680FF]/20 outline-none transition-all placeholder:text-[#BFBFBF] placeholder:font-normal"
                  />
                </div>
              </div>

              {error && (
                <p className="text-[11px] text-red-500 font-bold uppercase tracking-tight">{error}</p>
              )}

              <div className="space-y-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold uppercase tracking-widest text-[11px] transition-all flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                  <span>{loading ? 'Đang gửi...' : 'Gửi link đặt lại'}</span>
                </button>

                <Link
                  href="/login"
                  className="flex items-center justify-center space-x-2 text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest hover:text-[#262626] transition-colors"
                >
                  <ArrowLeft size={14} />
                  <span>Quay về Đăng nhập</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
