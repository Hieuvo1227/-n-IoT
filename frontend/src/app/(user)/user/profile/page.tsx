'use client';

import React, { useState, useRef } from 'react';
import useSWR from 'swr';
import { User, Lock, Mail, Phone, BadgeCheck, AlertCircle, Camera, Save, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/modules/auth/AuthContext';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useToast } from '@/components/shared/Toast';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function UserProfilePage() {
  const { toast } = useToast();
  const { refreshProfile } = useAuth();
  const { data: user, mutate } = useSWR('/auth/me', fetcher);
  const [activeTab, setActiveTab] = useState<'info' | 'security'>('info');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register: regProfile, handleSubmit: handleProfile, setValue: setProfileValue } = useForm();
  const { register: regPass, handleSubmit: handlePass, reset: resetPass } = useForm();

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size and type on frontend as well
    if (file.size > 2 * 1024 * 1024) {
      return toast({ title: 'FILE TOO LARGE', message: 'Kích thước ảnh không được vượt quá 2MB', variant: 'error' });
    }
    if (!file.type.match(/image\/(jpeg|png|webp)/)) {
      return toast({ title: 'INVALID TYPE', message: 'Chỉ chấp nhận định dạng JPG, PNG hoặc WebP', variant: 'error' });
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      // Optimistic preview
      const previewUrl = URL.createObjectURL(file);
      
      const res = await apiClient.post('/account/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      await mutate(); // Refresh local page data
      await refreshProfile(); // Refresh global context data (Header, etc.)
      setProfileValue('avatar_url', res.data.avatar_url);
      
      toast({ 
        title: 'IDENTITY UPDATED', 
        message: 'Ảnh đại diện của bạn đã được cập nhật thành công', 
        variant: 'success' 
      });
    } catch (error: any) {
      toast({ 
        title: 'UPLOAD FAILED', 
        message: error.response?.data?.message || 'Không thể tải ảnh lên', 
        variant: 'error' 
      });
    } finally {
      setUploading(false);
    }
  };

  const onUpdateProfile = async (data: any) => {
    try {
      setLoading(true);
      await apiClient.patch('/account/profile', data);
      await mutate();
      toast({ title: 'SUCCESS', message: 'Profile updated successfully', variant: 'success' });
    } catch (e) {
      toast({ title: 'ERROR', message: 'Failed to update profile', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const onChangePassword = async (data: any) => {
    if (data.new_password !== data.confirm_password) {
      return toast({ title: 'VALIDATION', message: 'New passwords do not match', variant: 'error' });
    }
    try {
      setLoading(true);
      await apiClient.post('/account/change-password', {
        old_password: data.old_password,
        new_password: data.new_password,
      });
      resetPass();
      toast({ title: 'SECURED', message: 'Password changed successfully', variant: 'success' });
    } catch (e: any) {
      toast({ title: 'ERROR', message: e.response?.data?.message || 'Failed to change password', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="p-8 text-center animate-pulse text-[#BFBFBF]">SYNCING PROFILE...</div>;

  return (
    <div className="space-y-6 pb-20">
      <PageHeader 
        title="Personal Identity & Security"
        description="Manage your organizational profile, credentials, and digital security parameters."
        portalName="MEMBER HUB"
      />

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar / Profile Card */}
        <div className="w-full lg:w-80 space-y-6">
           <Card className="text-center p-8 bg-white shadow-xl shadow-[#4680FF]/5">
              <div 
                onClick={handleAvatarClick}
                className="relative inline-block group cursor-pointer"
              >
                 <div className={`w-24 h-24 rounded-full border-4 border-[#F0F4FF] overflow-hidden bg-[#F8F9FA] mx-auto flex items-center justify-center transition-all ${uploading ? 'opacity-50' : 'group-hover:ring-4 group-hover:ring-[#4680FF]/10'}`}>
                    {user.avatar_url ? (
                      <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}`} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User size={40} className="text-[#BFBFBF]" />
                    )}
                 </div>
                 <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center text-white">
                    {uploading ? <Loader2 className="animate-spin" size={20} /> : <Camera size={20} />}
                 </div>
                 <input 
                   type="file"
                   ref={fileInputRef}
                   onChange={handleAvatarUpload}
                   className="hidden"
                   accept="image/png, image/jpeg, image/webp"
                 />
              </div>
              <div className="mt-4">
                 <h2 className="text-xl font-bold text-[#262626] uppercase tracking-tight italic">{user.full_name}</h2>
                 <p className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-[0.3em] mt-1">{user.role?.role_name || 'EMPLOYEE'}</p>
              </div>
              <div className="mt-6 pt-6 border-t border-[#F8F9FA] flex items-center justify-center space-x-2">
                 <BadgeCheck size={14} className="text-[#4680FF]" />
                 <span className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Verified Digital ID</span>
              </div>
           </Card>

           <div className="flex flex-col space-y-2">
              <button 
                onClick={() => setActiveTab('info')}
                className={`h-12 px-6 flex items-center space-x-3 transition-all font-bold uppercase text-[10px] tracking-widest ${
                  activeTab === 'info' ? 'bg-[#4680FF] text-white shadow-lg shadow-[#4680FF]/20' : 'bg-white text-[#8C8C8C] hover:bg-[#F0F4FF]/50'
                }`}
              >
                <User size={16} />
                <span>Personal Data</span>
              </button>
              <button 
                onClick={() => setActiveTab('security')}
                className={`h-12 px-6 flex items-center space-x-3 transition-all font-bold uppercase text-[10px] tracking-widest ${
                  activeTab === 'security' ? 'bg-[#4680FF] text-white shadow-lg shadow-[#4680FF]/20' : 'bg-white text-[#8C8C8C] hover:bg-[#F0F4FF]/50'
                }`}
              >
                <Lock size={16} />
                <span>Security Access</span>
              </button>
           </div>
        </div>

        {/* Form Area */}
        <div className="flex-1">
           {activeTab === 'info' ? (
             <Card title="Hồ sơ cá nhân" description="Cập nhật thông tin nhận diện cơ bản">
                <form onSubmit={handleProfile(onUpdateProfile)} className="space-y-6 mt-6">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                         <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
                            <User size={12} className="mr-2" /> Full Name
                         </label>
                         <input 
                           {...regProfile('name')}
                           defaultValue={user.full_name}
                           className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                         />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
                            <Phone size={12} className="mr-2" /> Primary Phone
                         </label>
                         <input 
                           {...regProfile('phone')}
                           defaultValue={user.phone}
                           className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                         />
                      </div>
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest flex items-center">
                         <Camera size={12} className="mr-2" /> Avatar Link (CDN URL)
                      </label>
                      <input 
                        {...regProfile('avatar_url')}
                        defaultValue={user.avatar_url}
                        placeholder="https://example.com/photo.jpg"
                        className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold text-[#262626] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                      />
                   </div>
                   <div className="pt-4 border-t border-[#F8F9FA]">
                      <button 
                        disabled={loading}
                        className="h-12 px-8 bg-[#262626] text-white rounded-none font-bold text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-black/10 hover:bg-black transition-all flex items-center space-x-3 disabled:opacity-50"
                      >
                         <Save size={16} />
                         <span>Save Identity Changes</span>
                      </button>
                   </div>
                </form>
             </Card>
           ) : (
             <Card title="Security Parameters" description="Manage your authentication and encryption keys">
                <form onSubmit={handlePass(onChangePassword)} className="space-y-6 mt-6">
                   <div className="p-4 bg-amber-50 border-l-4 border-amber-400 flex items-start space-x-3">
                      <AlertCircle size={20} className="text-amber-500 mt-0.5" />
                      <div>
                         <p className="text-xs font-bold text-amber-700 uppercase tracking-tight">Security Protocol</p>
                         <p className="text-[10px] font-bold text-amber-600 mt-1 uppercase tracking-tight leading-relaxed">Updating your password will rotate all active session keys. You may be required to re-authenticate on other devices.</p>
                      </div>
                   </div>

                   <div className="space-y-6">
                      <div className="space-y-2">
                         <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Current Password</label>
                         <input 
                           type="password"
                           {...regPass('old_password', { required: true })}
                           className="w-full h-12 px-4 bg-[#F8F9FA] border-none rounded-none text-sm font-bold focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                         />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">New Private Key</label>
                            <input 
                              type="password"
                              {...regPass('new_password', { required: true })}
                              className="w-full h-12 px-4 bg-[#F0F4FF] border-none rounded-none text-sm font-bold text-[#4680FF] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                            />
                         </div>
                         <div className="space-y-2">
                            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">Confirm New Key</label>
                            <input 
                              type="password"
                              {...regPass('confirm_password', { required: true })}
                              className="w-full h-12 px-4 bg-[#F0F4FF] border-none rounded-none text-sm font-bold text-[#4680FF] focus:ring-4 focus:ring-[#4680FF]/5 outline-none" 
                            />
                         </div>
                      </div>
                   </div>

                   <div className="pt-4 border-t border-[#F8F9FA]">
                      <button 
                        disabled={loading}
                        className="h-12 px-8 bg-black text-white rounded-none font-bold text-[10px] uppercase tracking-[0.2em] shadow-2xl shadow-black/20 hover:scale-105 transition-all flex items-center space-x-3 disabled:opacity-50"
                      >
                         <Lock size={16} />
                         <span>Cycle Security Keys</span>
                      </button>
                   </div>
                </form>
             </Card>
           )}
        </div>
      </div>
    </div>
  );
}
