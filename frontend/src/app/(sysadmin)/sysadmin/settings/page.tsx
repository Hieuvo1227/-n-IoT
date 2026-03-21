'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { 
  Settings, 
  ShieldCheck, 
  Zap, 
  Database, 
  Lock, 
  Globe, 
  Save, 
  RotateCcw, 
  AlertTriangle,
  Radio,
  Clock,
  Trash2,
  Activity
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { FormField, Input } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';

interface SettingsData {
  qr_token_ttl: number;
  max_failed_attempts: number;
  system_maintenance_mode: boolean;
  mqtt_broadcast_topic: string;
}

export default function GlobalSettingsPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [dbHealth, setDbHealth] = useState<any>(null);
  const { register, handleSubmit, reset, setValue, watch } = useForm<SettingsData>();
  
  const maintenanceMode = watch('system_maintenance_mode');

  const runDiagnostic = async () => {
    try {
      setChecking(true);
      const res = await apiClient.get('/settings/health');
      setDbHealth(res.data.databases);
    } catch (error) {
      console.error('Diagnostic failed', error);
    } finally {
      setChecking(false);
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/settings');
      reset(res.data);
      // Run initial diagnostic
      runDiagnostic();
    } catch (error) {
      console.error('Failed to fetch settings', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [reset]);

  const onSubmit = async (data: SettingsData) => {
    try {
      setSaving(true);
      await apiClient.patch('/settings', data);
      toast({
        title: 'Cấu hình đã được Đồng bộ',
        message: 'Các tham số kiến trúc toàn cục đã được cập nhật thành công.',
        variant: 'success'
      });
    } catch (error) {
      console.error('Update failed', error);
      toast({
        title: 'Đồng bộ Thất bại',
        message: 'Không thể cập nhật cấu hình. Vui lòng kiểm tra kết nối mạng.',
        variant: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeLogs = async () => {
    const isConfirmed = await confirm({
      title: 'Xóa Dữ liệu không thể hoàn tác',
      message: 'Bạn có chắc chắn không? Hành động này sẽ xóa vĩnh viễn tất cả nhật ký truy cập cũ hơn 30 ngày khỏi sổ cái sự kiện.',
      type: 'danger',
      confirmText: 'Thực hiện Xóa'
    });

    if (isConfirmed) {
      try {
        await apiClient.post('/settings/purge-logs');
        toast({
          title: 'Bắt đầu Xóa',
          message: 'Tiến trình xóa nhật ký kiểm tra đã bắt đầu. Tài nguyên hệ thống có thể bị ảnh hưởng.',
          variant: 'info'
        });
      } catch (error) {
        console.error('Purge failed', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-10 animate-pulse">
        <div className="h-20 bg-gray-50 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-64 bg-gray-50 rounded-3xl" />
          <div className="h-64 bg-gray-50 rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('settings' as any) || "Cấu hình Toàn cục"}
        description="Cấu hình Hệ thống - Điều chỉnh các tham số kiến trúc cốt lõi và chính sách bảo mật."
        portalName="QUẢN TRỊ"
      >
        <div className="flex items-center space-x-4">
           <button 
             onClick={() => fetchSettings()}
             className="h-12 w-12 flex items-center justify-center text-[#8C8C8C] hover:text-[#262626] bg-[#F8F9FA] border border-[#F0F0F0] rounded-none transition-all"
           >
             <RotateCcw size={20} />
           </button>
           <button
             onClick={handleSubmit(onSubmit)}
             disabled={saving}
             className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-12 min-w-[180px] rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center justify-center space-x-2 border-b-4 border-[#004AEB]"
           >
             <Save size={16} />
             <span>{saving ? 'Đang lưu...' : t('save_changes' as any) || 'Lưu Cấu hình'}</span>
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Security Parameters Column */}
        <div className="lg:col-span-2 space-y-10">
           <Card className="p-10 border-none shadow-2xl shadow-gray-200/50 rounded-none bg-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-none -mr-16 -mt-16 blur-3xl opacity-50" />
              <div className="flex items-center space-x-5 mb-10 pb-8 border-b border-gray-100 relative z-10">
                 <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-none flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <Lock size={24} className="text-white" />
                 </div>
                 <div>
                    <h3 className="text-2xl font-black font-display text-gray-900 tracking-tight leading-none">Tham số Bảo mật</h3>
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-[0.2em] mt-2">Chính sách Xác thực & Mã hóa Toàn cầu</p>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 relative z-10">
                 <FormField
                    label="Token QR Động TTL (Giây)"
                    description="Thời gian mã QR hiệu lực trước khi mã QR tự động làm mới."
                 >
                    <div className="relative group">
                       <div className="absolute inset-0 bg-blue-500/5 rounded-none blur-md opacity-0 group-focus-within:opacity-100 transition-opacity" />
                       <div className="relative flex items-center h-14 bg-gray-50 border border-gray-100 rounded-none px-6 group-focus-within:bg-white group-focus-within:border-blue-500/30 transition-all shadow-inner">
                          <Clock className="text-gray-400 group-focus-within:text-blue-500 transition-colors shrink-0" size={18} />
                          <input
                             type="number"
                             {...register('qr_token_ttl', { valueAsNumber: true })}
                             className="flex-1 bg-transparent border-none outline-none px-4 text-center text-lg font-black text-gray-900 font-mono tracking-widest placeholder:text-gray-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                             placeholder="30"
                          />
                           <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest shrink-0 w-10 text-right">GIÂY</span>
                       </div>
                    </div>
                 </FormField>

                 <FormField
                    label="Lượt Thử Thất Bại Tối Đa"
                    description="Số lần xác thực sai liên tiếp trước khi tài khoản bị khóa."
                 >
                    <div className="relative group">
                       <div className="absolute inset-0 bg-rose-500/5 rounded-none blur-md opacity-0 group-focus-within:opacity-100 transition-opacity" />
                       <div className="relative flex items-center h-14 bg-gray-50 border border-gray-100 rounded-none px-6 group-focus-within:bg-white group-focus-within:border-rose-500/30 transition-all shadow-inner">
                          <ShieldCheck className="text-gray-400 group-focus-within:text-rose-500 transition-colors shrink-0" size={18} />
                          <input
                             type="number"
                             {...register('max_failed_attempts', { valueAsNumber: true })}
                             className="flex-1 bg-transparent border-none outline-none px-4 text-center text-lg font-black text-gray-900 font-mono tracking-widest placeholder:text-gray-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                             placeholder="5"
                          />
                           <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest shrink-0 w-10 text-right">LẦN</span>
                       </div>
                    </div>
                 </FormField>
              </div>
           </Card>

            <Card className="p-10 border-none shadow-2xl shadow-gray-200/50 rounded-none bg-white">
              <div className="flex items-center justify-between mb-10 pb-8 border-b border-gray-100">
                 <div className="flex items-center space-x-5">
                    <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-none flex items-center justify-center shadow-sm">
                       <Database size={24} />
                    </div>
                    <div>
                       <h3 className="text-2xl font-black font-display text-gray-900 tracking-tight leading-none">Cơ sở dữ liệu</h3>
                       <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] mt-2">Nút PostgreSQL & MongoDB Cluster</p>
                    </div>
                 </div>
                 <button
                   type="button"
                   onClick={runDiagnostic}
                   disabled={checking}
                   className="h-12 px-8 bg-gray-900 hover:bg-black text-white text-[10px] font-bold font-sans uppercase tracking-[0.2em] rounded-none transition-all flex items-center justify-center space-x-3 shadow-xl shadow-gray-900/10"
                 >
                    <Activity size={16} className={checking ? 'animate-spin' : ''} />
                     <span>{checking ? 'Đang Kiểm tra...' : 'Kiểm tra Kết nối'}</span>
                 </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {/* Postgres Status Card */}
                  <div className="group p-8 bg-gray-50 rounded-none border border-gray-100 hover:border-emerald-500/20 hover:bg-white transition-all duration-500 relative overflow-hidden flex flex-col justify-between">
                    <div className={`absolute top-0 right-0 w-2 h-full ${dbHealth?.postgres?.status === 'up' ? 'bg-emerald-500' : 'bg-red-500'} opacity-0 group-hover:opacity-100 transition-opacity`} />
                    <div className="space-y-6">
                        <div className="flex items-start justify-between">
                           <div className="space-y-2">
                              <p className="text-[10px] font-black font-display text-gray-400 uppercase tracking-widest">Hệ thống Core</p>
                              <h4 className="text-lg font-black font-display text-gray-900 uppercase">PostgreSQL Master</h4>
                           </div>
                               {dbHealth?.postgres?.status === 'up' ? 'Trực tuyến' : 'Ngoại tuyến'}
                        </div>
                        <div className="flex items-center justify-between pt-4 border-t border-gray-200/50">
                           <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${dbHealth?.postgres?.status === 'up' ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.6)] animate-pulse' : 'bg-red-500'}`} />
                              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tighter">Độ trễ: {dbHealth?.postgres?.latency || 0}ms</span>
                           </div>
                           <Globe size={18} className="text-gray-300" />
                        </div>
                    </div>
                 </div>

                 {/* Mongo Status Card */}
                  <div className="group p-8 bg-gray-50 rounded-none border border-gray-100 hover:border-blue-500/20 hover:bg-white transition-all duration-500 relative overflow-hidden flex flex-col justify-between">
                    <div className={`absolute top-0 right-0 w-2 h-full ${dbHealth?.mongodb?.status === 'up' ? 'bg-blue-500' : 'bg-red-500'} opacity-0 group-hover:opacity-100 transition-opacity`} />
                    <div className="space-y-6">
                        <div className="flex items-start justify-between">
                           <div className="space-y-2">
                              <p className="text-[10px] font-black font-display text-gray-400 uppercase tracking-widest">Sổ cái IoT</p>
                              <h4 className="text-lg font-black font-display text-gray-900 uppercase">MongoDB Cluster</h4>
                           </div>
                               {dbHealth?.mongodb?.status === 'up' ? 'Hoạt động' : 'Mất kết nối'}
                        </div>
                        <div className="flex items-center justify-between pt-4 border-t border-gray-200/50">
                           <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${dbHealth?.mongodb?.status === 'up' ? 'bg-blue-500 shadow-[0_0_12px_rgba(70,128,255,0.6)] animate-pulse' : 'bg-red-500'}`} />
                              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tighter">Độ trễ: {dbHealth?.mongodb?.latency || 0}ms</span>
                           </div>
                           <Zap size={18} className="text-gray-300" />
                        </div>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="p-10 border-none shadow-2xl shadow-gray-200/50 rounded-none bg-white overflow-hidden relative">
              <div className="flex items-center space-x-5 mb-10 pb-8 border-b border-gray-100">
                 <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-none flex items-center justify-center shadow-sm">
                    <Radio size={24} />
                 </div>
                 <div>
                    <h3 className="text-2xl font-black font-display text-gray-900 tracking-tight leading-none">Hạ tầng IoT</h3>
                    <p className="text-[10px] font-bold text-amber-600 uppercase tracking-[0.2em] mt-2">MQTT & Giao thức Truyền tải Toàn cầu</p>
                 </div>
              </div>

              <FormField
                label="Chủ đề Phát sóng (Broadcast Topic)"
                description="Kênh MQTT ưu tiên cho các lệnh khẩn cấp và đồng bộ hóa toàn bộ nút mạng."
              >
                 <div className="relative group">
                    <div className="relative flex items-center h-14 bg-gray-50 border border-gray-100 rounded-none px-6 group-focus-within:bg-white group-focus-within:border-amber-500/30 transition-all shadow-inner">
                       <Zap className="text-gray-400 group-focus-within:text-amber-500 transition-colors shrink-0" size={18} />
                       <input
                          {...register('mqtt_broadcast_topic')}
                          className="w-full h-full bg-transparent border-none outline-none pl-4 text-base font-black text-gray-900 font-mono tracking-tight"
                          placeholder="sams/broadcast/global"
                       />
                    </div>
                 </div>
              </FormField>
           </Card>
        </div>

        {/* Action Panel / Danger Zone Column */}
        <div className="space-y-10">
           <Card className="p-10 border-none shadow-2xl shadow-gray-200/50 rounded-none bg-white overflow-hidden relative group h-fit">
              <div className={`absolute inset-0 bg-red-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${maintenanceMode ? 'opacity-100' : ''}`} />
              <div className="absolute top-0 right-0 p-8">
                 <Zap size={48} className={`opacity-10 ${maintenanceMode ? 'text-red-500 animate-pulse' : 'text-blue-500'}`} />
              </div>

              <div className="space-y-8 relative z-10">
                 <div>
                    <h3 className="text-2xl font-black font-display text-gray-900 tracking-tight leading-none">Trạng thái</h3>
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-[0.2em] mt-2">Điều khiển Bảo trì Hệ thống</p>
                 </div>

                 <div className={`p-6 rounded-none border transition-all duration-500 ${maintenanceMode ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                           <p className={`text-base font-black font-display uppercase ${maintenanceMode ? 'text-red-600' : 'text-gray-900'}`}>Chế độ Bảo trì</p>
                           <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tight leading-relaxed">Đình chỉ mọi truy cập không phải Admin.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setValue('system_maintenance_mode', !maintenanceMode)}
                          className={`w-14 h-8 rounded-none transition-all relative shadow-lg ${maintenanceMode ? 'bg-red-500 shadow-red-500/20' : 'bg-gray-300 shadow-gray-400/20'}`}
                        >
                           <div className={`absolute top-1.5 w-5 h-5 bg-white rounded-none transition-all shadow-md ${maintenanceMode ? 'left-7.5 translate-x-1.5' : 'left-1.5'}`} />
                        </button>
                    </div>
                 </div>

                 {maintenanceMode && (
                    <div className="p-6 bg-red-600 rounded-none shadow-xl shadow-red-600/20 flex items-start space-x-4 animate-in zoom-in duration-300">
                        <AlertTriangle size={20} className="text-white shrink-0 mt-1" />
                        <p className="text-[11px] font-black text-white leading-relaxed uppercase tracking-wider">
                           Hệ thống đang bảo trì. Tất cả cổng và mã QR bị vô hiệu hóa.
                        </p>
                    </div>
                 )}

                 <Card className="p-6 bg-amber-50/30 border-amber-100 flex items-start space-x-4">
               <AlertCircle size={20} className="text-amber-500 shrink-0" />
               <div>
                  <p className="text-[10px] font-bold font-sans text-amber-600 uppercase tracking-widest mb-1">Thông báo An ninh</p>
                  <p className="text-[9px] font-bold text-amber-800 leading-relaxed uppercase tracking-tight">
                    Việc thu hồi quyền truy cập sẽ lập tức đưa thẻ vào danh sách đen của các nút IoT. Hành động này được ghi nhật ký để phục vụ điều tra.
                  </p>
               </div>
            </Card>
                 <div className="p-6 bg-amber-50 rounded-none border border-amber-100 flex items-start space-x-4">
                    <AlertTriangle size={20} className="text-amber-500 shrink-0 mt-1" />
                    <p className="text-[10px] font-bold text-amber-700 leading-relaxed uppercase tracking-tight">
                       Cảnh báo: Chế độ này sẽ ngay lập tức chấm dứt tất cả các phiên làm việc của nhân viên.
                    </p>
                 </div>
              </div>
           </Card>
           <Card className="p-10 border-none shadow-2xl shadow-red-200/20 bg-red-50/30 rounded-none relative overflow-hidden h-fit">
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full -mr-16 -mt-16 blur-3xl opacity-50" />
              <div className="space-y-8 relative z-10">
                 <div>
                    <h3 className="text-2xl font-black font-display text-red-600 tracking-tight leading-none text-center lg:text-left">Cảnh báo An ninh</h3>
                    <p className="text-[10px] font-bold text-red-500 uppercase tracking-[0.2em] mt-2 text-center lg:text-left">Dữ liệu Nhân sự & Sổ cái Sự kiện</p>
                 </div>

                 <div className="p-8 bg-white/60 backdrop-blur-md rounded-none border border-red-100 shadow-xl shadow-red-500/5 text-center flex flex-col items-center">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-loose mb-8">
                       Bắt đầu tiến trình xóa dữ liệu cũ (<span className="text-red-500">30 ngày</span>) để tối ưu hóa hiệu suất truy vấn hệ thống.
                    </p>
                    <button
                      type="button"
                      onClick={handlePurgeLogs}
                      className="w-full h-16 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-black font-display uppercase text-[11px] tracking-[0.2em] rounded-none transition-all flex items-center justify-center space-x-3 shadow-2xl shadow-red-600/40"
                    >
                       <span>Xóa Nhật ký 30 ngày</span>
                    </button>
                 </div>

                 <div className="flex items-center justify-center space-x-3 opacity-30 group-hover:opacity-100 transition-opacity">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <p className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em]">
                       Lần xóa cuối: 17.03.2026
                    </p>
                 </div>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}
