"use client";

import React, { useState, useRef } from 'react';
import useSWR from 'swr';
import { User, Lock, Mail, Phone, BadgeCheck, Camera, Save, Loader2, Activity, CreditCard, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useToast } from '@/components/shared/Toast';

// Sub-components for Lazy Loading
import PersonalDataTab from './components/PersonalDataTab';
import AccessLogsTab from './components/AccessLogsTab';
import CredentialsTab from './components/CredentialsTab';
import SecurityTab from './components/SecurityTab';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

type ProfileTab = 'info' | 'activity' | 'credentials' | 'security';

export default function UserProfilePage() {
  const { toast } = useToast();
  const { refreshProfile } = useAuth();
  const { data: user, mutate } = useSWR('/auth/me', fetcher);
  const [activeTab, setActiveTab] = useState<ProfileTab>('info');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      return toast({ title: 'FILE TOO LARGE', message: 'Kích thước ảnh không được vượt quá 2MB', variant: 'error' });
    }
    
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      
      await apiClient.post('/account/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      await mutate(); 
      await refreshProfile(); 
      
      // OPTIONAL: If the user still sees old avatar due to JWT cookie, 
      // we could force a reload, but let's try with refreshProfile first.
      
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

  if (!user) return <div className="p-8 text-center animate-pulse text-[#BFBFBF] uppercase tracking-widest text-[10px]">Đang tải cấu hình nhân sự...</div>;

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      <PageHeader 
        title="Personal Identity & Audit"
        description="Quản lý hồ sơ công vụ, lịch sử truy cập và các tham số bảo mật cá nhân."
        portalName="MEMBER HUB"
      />

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar / Profile Card */}
        <div className="w-full lg:w-80 space-y-6">
           <Card className="text-center p-8 bg-white border-none shadow-xl shadow-gray-200/50 rounded-none relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50/50 rounded-none -mr-12 -mt-12 blur-3xl group-hover:bg-blue-100/50 transition-colors" />
              
              <div 
                onClick={handleAvatarClick}
                className="relative inline-block group cursor-pointer"
              >
                 <div className={`w-24 h-24 rounded-none border-2 border-gray-100 overflow-hidden bg-[#F8F9FA] mx-auto flex items-center justify-center transition-all ${uploading ? 'opacity-50' : 'group-hover:border-[#4680FF]'}`}>
                    {user.avatar_url ? (
                      <img src={user.avatar_url.startsWith('http') ? user.avatar_url : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}`} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <User size={40} className="text-[#BFBFBF]" />
                    )}
                 </div>
                 <div className="absolute inset-0 bg-black/40 rounded-none opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center text-white">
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
              <div className="mt-6 relative z-10">
                 <h2 className="text-xl font-black font-display text-[#262626] uppercase tracking-tight italic">{user.full_name}</h2>
                 <p className="text-[9px] font-black text-[#4680FF] uppercase tracking-[0.3em] mt-2 bg-blue-50 inline-block px-3 py-1">{user.role?.role_name || 'EMPLOYEE'}</p>
              </div>
              <div className="mt-6 pt-6 border-t border-gray-50 flex items-center justify-center space-x-2 opacity-50">
                 <BadgeCheck size={14} className="text-[#4680FF]" />
                 <span className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Verified Digital ID</span>
              </div>
           </Card>

           <div className="flex flex-col space-y-1">
              {[
                { id: 'info', label: 'Thông số Nhân diện', icon: User },
                { id: 'activity', label: 'Nhật ký Truy cập', icon: Activity },
                { id: 'credentials', label: 'Quản lý Định danh', icon: CreditCard },
                { id: 'security', label: 'Lớp Bảo mật', icon: Lock },
              ].map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as ProfileTab)}
                  className={`h-14 px-6 flex items-center justify-between transition-all font-bold uppercase text-[10px] tracking-widest group ${
                    activeTab === tab.id 
                      ? 'bg-[#262626] text-white shadow-xl shadow-black/10' 
                      : 'bg-white text-[#8C8C8C] hover:bg-gray-50 border-b border-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <tab.icon size={16} className={activeTab === tab.id ? 'text-[#4680FF]' : 'group-hover:text-[#4680FF] transition-colors'} />
                    <span>{tab.label}</span>
                  </div>
                  {activeTab === tab.id && <div className="w-1.5 h-1.5 bg-[#4680FF] rounded-none animate-pulse" />}
                </button>
              ))}
           </div>
        </div>

        {/* Dynamic Form Area - Lazy Loading logic by conditional rendering */}
        <div className="flex-1 min-h-[600px] animate-in slide-in-from-right-4 duration-500">
           {activeTab === 'info' && <PersonalDataTab />}
           {activeTab === 'activity' && <AccessLogsTab />}
           {activeTab === 'credentials' && <CredentialsTab />}
           {activeTab === 'security' && <SecurityTab />}
        </div>
      </div>
    </div>
  );
}
