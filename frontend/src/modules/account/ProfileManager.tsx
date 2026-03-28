'use client';

import React, { useState, useEffect, useRef } from 'react';
import apiClient from '@/lib/api-client';
import { 
  User, 
  Mail, 
  Shield, 
  Key, 
  MapPin, 
  Camera, 
  Save, 
  History,
  Phone,
  Activity,
  Heart,
  FileText,
  Briefcase,
  Contact,
  Fingerprint,
  QrCode,
  Download,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { FormField, Input } from '@/components/shared/FormPrimitives';
import { useAuth } from '@/modules/auth/AuthContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { PageHeader } from '@/components/shared/PageHeader';

export const ProfileManager: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { alert } = useConfirm();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t, language } = useTranslation();
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    secondary_email: '',
    phone: '',
    address: '',
    department: '',
    employee_code: '',
    administrative_bio: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    id_card_number: '',
    id_card_date: '',
    id_card_location: '',
    tax_id: '',
    tax_id_date: '',
    gender: '',
    hometown: '',
    nationality: '',
    ethnicity: '',
    religion: '',
    birthday: '',
    birth_place: '',
    marital_status: '',
    education_level: '',
    degree: '',
  });
  const [activeTab, setActiveTab] = useState('basic');
  const [passwords, setPasswords] = useState({
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await apiClient.get('/users/me');
        const data = response.data;
        setFormData({
          full_name: data.full_name || '',
          email: data.email || '',
          secondary_email: data.secondary_email || '',
          phone: data.phone || '',
          address: data.address || '',
          department: data.roles?.some((r: any) => r.role_name === 'SUPER_ADMIN') ? 'Central Intelligence' : (data.roles?.[0]?.role_name || 'Operations'),
          employee_code: data.employee_code || 'EV-ADMIN-2026',
          administrative_bio: data.administrative_bio || '',
          emergency_contact_name: data.emergency_contact_name || '',
          emergency_contact_phone: data.emergency_contact_phone || '',
          id_card_number: data.id_card_number || '',
          id_card_date: data.id_card_date || '',
          id_card_location: data.id_card_location || '',
          tax_id: data.tax_id || '',
          tax_id_date: data.tax_id_date || '',
          gender: data.gender || '',
          hometown: data.hometown || '',
          nationality: data.nationality || '',
          ethnicity: data.ethnicity || '',
          religion: data.religion || '',
          birthday: data.birthday || '',
          birth_place: data.birth_place || '',
          marital_status: data.marital_status || '',
          education_level: data.education_level || '',
          degree: data.degree || '',
        });
      } catch (error) {
        console.error('Failed to fetch profile', error);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.password && passwords.password !== passwords.confirmPassword) {
      await alert({
        title: 'Security Mismatch',
        message: 'The new secret passwords do not match. Identity convergence failed.',
        type: 'danger'
      });
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        full_name: formData.full_name,
        email: formData.email,
        secondary_email: formData.secondary_email,
        phone: formData.phone,
        address: formData.address,
        administrative_bio: formData.administrative_bio,
        emergency_contact_name: formData.emergency_contact_name,
        emergency_contact_phone: formData.emergency_contact_phone,
        id_card_number: formData.id_card_number,
        id_card_date: formData.id_card_date,
        id_card_location: formData.id_card_location,
        tax_id: formData.tax_id,
        tax_id_date: formData.tax_id_date,
        gender: formData.gender,
        hometown: formData.hometown,
        nationality: formData.nationality,
        ethnicity: formData.ethnicity,
        religion: formData.religion,
        birthday: formData.birthday,
        birth_place: formData.birth_place,
        marital_status: formData.marital_status,
        education_level: formData.education_level,
        degree: formData.degree,
      };

      // Strip empty strings and undefined values to prevent constraint errors
      Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === undefined) {
          payload[key] = null;
        }
      });

      if (passwords.password) {
        payload.password = passwords.password;
      }

      await apiClient.patch('/users/me', payload);
      
      setSaving(false);
      toast({
        title: 'Vault Sync Complete',
        message: 'Your administrative identity has been synchronized with the security vault.',
        variant: 'success'
      });
      // Clear password fields after success
      setPasswords({ password: '', confirmPassword: '' });
    } catch (error: any) {
      const errorMsg = error.response?.data?.message 
        ? (Array.isArray(error.response.data.message) ? error.response.data.message.join(', ') : error.response.data.message)
        : error.response?.data?.error || error.message || 'Unknown network error';

      setSaving(false);
      await alert({
        title: 'Sync Error',
        message: `Failed to synchronize with the security vault. Details: ${errorMsg}`,
        type: 'danger'
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        return toast({ title: 'FILE TOO LARGE', message: 'Kích thước ảnh không được vượt quá 2MB', variant: 'error' });
      }

      setSaving(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await apiClient.post('/account/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const newAvatarUrl = response.data.avatar_url;
        setAvatarPreview(newAvatarUrl.startsWith('http') ? newAvatarUrl : `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${newAvatarUrl}`);
        
        toast({
          title: 'Avatar Synchronized',
          message: 'Ảnh chân dung đã được tải lên và lưu trữ thành công trên server.',
          variant: 'success'
        });
        
        // Refresh AuthContext profile
        await refreshProfile();
      } catch (error: any) {
        toast({
          title: 'Upload Failed',
          message: error.response?.data?.message || 'Không thể tải ảnh lên',
          variant: 'error'
        });
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700 w-full">
      <PageHeader 
        title={t('account_intelligence' as any)}
        description={t('profile_description' as any) || "Manage your administrative identity and security protocols."}
      >
        <Button onClick={handleSave} disabled={saving} className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-[0.3em] px-8 rounded-none shadow-lg shadow-[#4680FF]/15 transform active:scale-95 transition-all group border-b-4 border-[#004AEB]">
           <Save size={16} className="mr-2 group-hover:rotate-12 transition-transform" />
           {saving ? 'Synchronizing...' : t('update_identity' as any)}
        </Button>
      </PageHeader>

      <div className="w-full">
           <Card className="border-[#F0F0F0] rounded-none overflow-hidden bg-white">
              {/* Tab Bar */}
              <div className="flex bg-[#F8F9FA] border-b border-[#F0F0F0] overflow-x-auto scrollbar-hide">
                 {[
                    { id: 'basic', label: t('basic_info' as any), icon: <User size={14} /> },
                    { id: 'work', label: t('work_process' as any), icon: <Briefcase size={14} /> },
                    { id: 'contact', label: t('contact_info' as any), icon: <Contact size={14} /> },
                    { id: 'security', label: t('security_access' as any), icon: <Shield size={14} /> }
                 ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center space-x-2 px-8 py-5 text-[10px] font-bold font-sans uppercase tracking-widest transition-all relative ${
                        activeTab === tab.id 
                          ? 'text-[#4680FF] bg-white border-x border-[#F0F0F0] -mb-[1px]' 
                          : 'text-[#8C8C8C] hover:text-[#262626] hover:bg-[#F0F0F0]/50'
                      }`}
                    >
                       {tab.id === activeTab && (
                          <div className="absolute top-0 left-0 w-full h-[2px] bg-[#4680FF]" />
                       )}
                       {tab.icon}
                       <span>{tab.label}</span>
                    </button>
                 ))}
              </div>

              {/* Tab Content */}
              <div className="p-10">
                 {activeTab === 'basic' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-12">
                       {/* Integrated Avatar & Identity Section */}
                       <div className="relative overflow-hidden border border-[#F0F0F0] group rounded-none flex flex-col md:flex-row items-center p-8 bg-[#F8F9FA] gap-8">
                          <div className="relative shrink-0 w-32 h-32 bg-white rounded-full border-4 border-white shadow-md flex items-center justify-center overflow-hidden">
                             <div className="w-full h-full bg-[#F8F9FA] flex items-center justify-center text-4xl font-bold font-sans text-[#4680FF] overflow-hidden">
                                {avatarPreview || (user?.avatar_url) ? (
                                  <img 
                                    src={avatarPreview || (user?.avatar_url?.startsWith('http') ? user.avatar_url : (user?.avatar_url ? `${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${user.avatar_url}` : undefined)) || undefined} 
                                    alt="Avatar" 
                                    className="w-full h-full object-cover" 
                                  />
                                ) : (
                                  formData.full_name?.charAt(0) || 'U'
                                )}
                                <div className="absolute bottom-1 right-1 bg-white p-1 rounded-full shadow-lg border border-slate-100 z-10">
                                  <Camera size={14} className="text-blue-600" />
                                </div>
                             </div>
                             <div 
                               onClick={() => fileInputRef.current?.click()}
                               className="absolute inset-0 bg-black/5 hover:bg-black/30 group-hover:opacity-100 transition-all flex flex-col items-center justify-center cursor-pointer"
                             >
                                <Camera size={24} className="text-white drop-shadow-md opacity-0 group-hover:opacity-100" />
                                <span className="text-[7px] font-bold mt-1 uppercase tracking-widest text-white drop-shadow-md opacity-0 group-hover:opacity-100">{t('update_identity' as any)}</span>
                             </div>
                             <input 
                               type="file" 
                               ref={fileInputRef} 
                               onChange={handleFileChange} 
                               className="hidden" 
                               accept="image/*"
                             />
                          </div>

                          <div className="flex-1 text-center md:text-left">
                             <h2 className="text-2xl font-bold font-sans text-[#262626] uppercase tracking-tight mb-2">{formData.full_name || 'Personnel'}</h2>
                             <p className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.2em] mb-4">
                                {user?.roles?.includes('SUPER_ADMIN') ? 'INFRASTRUCTURE MANAGEMENT' : (formData.department || 'SECURITY PERSONNEL')}
                             </p>
                             
                             <div className="flex items-center justify-center md:justify-start space-x-3 overflow-x-auto pb-2 scrollbar-hide">
                                {user?.roles?.map(r => (
                                   <span key={r} className="px-3 py-1 bg-white text-[#4680FF] shadow-sm text-[10px] font-bold font-sans uppercase tracking-widest whitespace-nowrap">{r}</span>
                                ))}
                                <span className="px-3 py-1 bg-white text-green-600 shadow-sm text-[10px] font-bold font-sans uppercase tracking-widest">{t('active' as any)}</span>
                             </div>
                          </div>
                       </div>

                       {/* Basic Metadata */}
                       <div className="space-y-8">
                          <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                             <CheckCircle2 size={18} className="text-[#262626]" />
                             <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('basic_info' as any)}</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                             <FormField label={<>{t('employee_name' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Họ tên đầy đủ' : 'Full name'})</span></>}>
                                <Input 
                                  value={formData.full_name} 
                                  onChange={e => setFormData({...formData, full_name: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={<>{t('employee_code_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Mã định danh duy nhất' : 'Unique ID'})</span></>}>
                                <Input 
                                  value={formData.employee_code} 
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs text-[#BFBFBF]"
                                  disabled
                                />
                             </FormField>
                             <FormField label={<>{t('gender_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Giới tính pháp lý' : 'Legal gender'})</span></>}>
                                <select 
                                  value={formData.gender}
                                  onChange={e => setFormData({...formData, gender: e.target.value})}
                                  className="h-12 w-full bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs focus:ring-1 focus:ring-[#4680FF]/20"
                                >
                                   <option value="">{language === 'vi' ? 'Chọn giới tính' : 'Select Gender'}</option>
                                   <option value="Nam">{language === 'vi' ? 'Nam' : 'Male'}</option>
                                   <option value="Nữ">{language === 'vi' ? 'Nữ' : 'Female'}</option>
                                   <option value="Khác">{language === 'vi' ? 'Khác' : 'Other'}</option>
                                </select>
                             </FormField>
                             <FormField label={<>{t('id_card_number_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Căn cước công dân/Hộ chiếu' : 'CCCD/Passport'})</span></>}>
                                <Input 
                                  value={formData.id_card_number} 
                                  onChange={e => setFormData({...formData, id_card_number: e.target.value})}
                                  placeholder={language === 'vi' ? 'Ví dụ: 00120300... (Số CCCD)' : 'Example: Passport No.'}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs placeholder:italic placeholder:font-medium placeholder:opacity-50"
                                />
                             </FormField>
                             <FormField label={<>{t('id_card_date_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Ngày phát hành trên thẻ' : 'Issued date'})</span></>}>
                                <Input 
                                  type="date"
                                  value={formData.id_card_date} 
                                  onChange={e => setFormData({...formData, id_card_date: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={<>{t('id_card_location_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Nơi cấp thẻ' : 'Issuing authority'})</span></>}>
                                <Input 
                                  value={formData.id_card_location} 
                                  onChange={e => setFormData({...formData, id_card_location: e.target.value})}
                                  placeholder={language === 'vi' ? 'Ví dụ: Cục Cảnh sát QLHC về TTXH' : 'Example: Immigration Department'}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs placeholder:italic placeholder:font-medium placeholder:opacity-50"
                                />
                             </FormField>
                             <FormField label={<>{t('tax_id_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Mã số thuế cá nhân' : 'Personal Tax ID'})</span></>}>
                                <Input 
                                  value={formData.tax_id} 
                                  onChange={e => setFormData({...formData, tax_id: e.target.value})}
                                  placeholder={language === 'vi' ? 'Nhập mã số thuế cá nhân của bạn' : 'Enter your Personal Tax ID'}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs placeholder:italic placeholder:font-medium placeholder:opacity-50"
                                />
                             </FormField>
                             <FormField label={<>{t('tax_id_date_label' as any)} <span className="text-[8px] opacity-60 ml-1 font-normal lowercase normal-case">({language === 'vi' ? 'Ngày đăng ký thuế' : 'Tax reg date'})</span></>}>
                                <Input 
                                  type="date"
                                  value={formData.tax_id_date} 
                                  onChange={e => setFormData({...formData, tax_id_date: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                          </div>
                       </div>

                       {/* Personal Metadata */}
                       <div className="space-y-8">
                          <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                             <Fingerprint size={18} className="text-[#262626]" />
                             <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('personal_info' as any)}</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                             <FormField label={t('birthday_label' as any)}>
                                <Input 
                                  type="date"
                                  value={formData.birthday} 
                                  onChange={e => setFormData({...formData, birthday: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('birth_place_label' as any)}>
                                <Input 
                                  value={formData.birth_place} 
                                  onChange={e => setFormData({...formData, birth_place: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('hometown_label' as any)}>
                                <Input 
                                  value={formData.hometown} 
                                  onChange={e => setFormData({...formData, hometown: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('nationality_label' as any)}>
                                <Input 
                                  value={formData.nationality} 
                                  onChange={e => setFormData({...formData, nationality: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('ethnicity_label' as any)}>
                                <Input 
                                  value={formData.ethnicity} 
                                  onChange={e => setFormData({...formData, ethnicity: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('religion_label' as any)}>
                                <Input 
                                  value={formData.religion} 
                                  onChange={e => setFormData({...formData, religion: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('marital_status_label' as any)}>
                                <select 
                                  value={formData.marital_status}
                                  onChange={e => setFormData({...formData, marital_status: e.target.value})}
                                  className="h-12 w-full bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs focus:ring-1 focus:ring-[#4680FF]/20"
                                >
                                   <option value="">{language === 'vi' ? 'Chọn tình trạng' : 'Select Status'}</option>
                                   <option value="Độc thân">{language === 'vi' ? 'Độc thân' : 'Single'}</option>
                                   <option value="Đã kết hôn">{language === 'vi' ? 'Đã kết hôn' : 'Married'}</option>
                                   <option value="Ly hôn">{language === 'vi' ? 'Ly hôn' : 'Divorced'}</option>
                                </select>
                             </FormField>
                             <FormField label={t('education_level_label' as any)}>
                                <Input 
                                  value={formData.education_level} 
                                  onChange={e => setFormData({...formData, education_level: e.target.value})}
                                  placeholder={t('education_level_placeholder' as any)}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('degree_label' as any)}>
                                <Input 
                                  value={formData.degree} 
                                  onChange={e => setFormData({...formData, degree: e.target.value})}
                                  placeholder={t('degree_placeholder' as any)}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                          </div>
                       </div>
                    </div>
                 )}

                  {activeTab === 'work' && (
                     <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                        <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-6">
                           <div className="flex items-center space-x-3">
                              <Briefcase size={18} className="text-[#262626]" />
                              <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('work_process' as any)}</h3>
                           </div>
                           
                           <div className="flex items-center space-x-3">
                              <button className="h-9 px-4 text-[9px] font-bold font-sans uppercase tracking-widest rounded-none border border-[#F0F0F0] bg-white hover:bg-[#F8F9FA] transition-all flex items-center justify-center text-[#262626]">
                                 <Download size={12} className="mr-2 text-[#4680FF]" /> {t('download_profile' as any)}
                              </button>
                              <button className="h-9 px-4 text-[9px] font-bold font-sans uppercase tracking-widest rounded-none border border-[#F0F0F0] bg-white hover:bg-[#F8F9FA] transition-all flex items-center justify-center text-[#262626]">
                                 <FileText size={12} className="mr-2 text-[#4680FF]" /> {t('download_contract' as any)}
                              </button>
                           </div>
                        </div>
                        
                        <div className="space-y-6">
                           <div className="p-6 bg-white border border-[#F0F0F0] rounded-none hover:border-[#4680FF]/30 transition-all flex items-start space-x-4">
                              <div className="w-10 h-10 bg-indigo-50 text-[#4680FF] flex items-center justify-center shrink-0">
                                 <Activity size={18} />
                              </div>
                              <div className="space-y-1">
                                 <h4 className="text-sm font-bold font-sans text-[#262626] uppercase">Strategic Infrastructure Guard</h4>
                                 <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">SAMS Operations Central • 2024 - Present</p>
                                 <p className="text-[11px] font-medium text-[#8C8C8C] leading-relaxed pt-2">Overseeing the secure deployment of IoT access nodes and maintaining high-level tactical encryption protocols for the entire facility.</p>
                              </div>
                           </div>

                           <div className="p-6 bg-[#F8F9FA] border border-dashed border-[#F0F0F0] rounded-none rotate-0 flex flex-col items-center justify-center py-12">
                              <History size={32} className="text-[#D1D1D1] mb-4" />
                              <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-[0.2em]">{t('work_process_sync_message' as any)}</p>
                           </div>
                        </div>
                     </div>
                  )}

                 {activeTab === 'contact' && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-12">
                       <div className="space-y-8">
                          <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                             <Contact size={18} className="text-[#262626]" />
                             <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('contact_info' as any)}</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
                             <FormField label={t('phone_label' as any)}>
                                <Input 
                                  value={formData.phone} 
                                  onChange={e => setFormData({...formData, phone: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('secure_email_label' as any)}>
                                <Input 
                                  value={formData.email} 
                                  onChange={e => setFormData({...formData, email: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('secondary_email_label' as any)}>
                                <Input 
                                  value={formData.secondary_email} 
                                  onChange={e => setFormData({...formData, secondary_email: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                             <FormField label={t('address_label' as any)}>
                                <Input 
                                  value={formData.address} 
                                  onChange={e => setFormData({...formData, address: e.target.value})}
                                  className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                />
                             </FormField>
                          </div>
                       </div>
                       
                       <div className="space-y-8">
                           <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                              <Heart size={18} className="text-[#262626]" />
                              <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('emergency_contact' as any)}</h3>
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <FormField label={t('emergency_name_label' as any)}>
                                 <Input 
                                   value={formData.emergency_contact_name} 
                                   onChange={e => setFormData({...formData, emergency_contact_name: e.target.value})}
                                   className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                 />
                              </FormField>
                              <FormField label={t('emergency_phone_label' as any)}>
                                 <Input 
                                   value={formData.emergency_contact_phone} 
                                   onChange={e => setFormData({...formData, emergency_contact_phone: e.target.value})}
                                   className="h-12 bg-[#F8F9FA] border-none rounded-none px-4 font-bold text-xs"
                                 />
                              </FormField>
                           </div>
                        </div>
                    </div>
                 )}

                  {activeTab === 'security' && (
                     <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-12">
                        <div className="space-y-8">
                           <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                              <Key size={18} className="text-[#262626]" />
                              <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('change_password_vault' as any)}</h3>
                           </div>
                           <div className="bg-[#F8F9FA] p-8 mt-6">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                 <Input 
                                   type="password" 
                                   placeholder={t('new_password' as any)} 
                                   value={passwords.password}
                                   onChange={e => setPasswords({...passwords, password: e.target.value})}
                                   className="h-12 bg-white border-none rounded-none px-4 font-bold text-xs shadow-sm" 
                                 />
                                 <Input 
                                   type="password" 
                                   placeholder={t('confirm_new_password' as any)} 
                                   value={passwords.confirmPassword}
                                   onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})}
                                   className="h-12 bg-white border-none rounded-none px-4 font-bold text-xs shadow-sm" 
                                 />
                              </div>
                           </div>
                        </div>
 
                        <div className="space-y-6">
                           <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                              <FileText size={18} className="text-[#262626]" />
                              <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">{t('bio_label' as any)}</h3>
                           </div>
                           <textarea 
                             value={formData.administrative_bio || ''} 
                             onChange={e => setFormData({...formData, administrative_bio: e.target.value})}
                             placeholder={t('bio_placeholder' as any)}
                             className="w-full min-h-[150px] bg-[#F8F9FA] border-none rounded-none p-6 font-bold text-xs resize-none focus:ring-1 focus:ring-[#4680FF]/20 transition-all outline-none"
                           />
                        </div>

                        {/* Integrated QR Code in Security Section */}
                        <div className="space-y-8">
                           <div className="flex items-center space-x-3 border-b border-[#F0F0F0] pb-6">
                              <QrCode size={18} className="text-[#262626]" />
                              <h3 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-widest font-bold">TACTICAL ID VERIFICATION</h3>
                           </div>
                           
                           <div className="bg-[#F8F9FA] p-12 flex flex-col items-center justify-center">
                               <div className="relative w-48 h-48 bg-white border border-[#E1E8ED] p-2 flex flex-col mb-6 group/qr">
                                  <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#4680FF]" />
                                  <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#4680FF]" />
                                  <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[#4680FF]" />
                                  <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#4680FF]" />
                                  
                                  <div className="aspect-square bg-[#F8F9FA] flex items-center justify-center opacity-80 group-hover/qr:opacity-100 transition-opacity">
                                     <QrCode size={160} strokeWidth={1} className="text-[#262626]" />
                                  </div>
                               </div>
                               <p className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.2em] text-center max-w-sm">
                                 Scan for verified tactical clearance. Only authorized scanning nodes may retrieve encrypted parameters.
                                </p>
                           </div>
                        </div>
                    </div>
                 )}
              </div>
           </Card>
        </div>
      </div>
  );
};
