'use client';

import React, { useState } from 'react';
import { 
  Settings, 
  Bell, 
  Moon, 
  Sun, 
  Languages, 
  Smartphone, 
  Eye, 
  Shield,
  Save,
  RotateCcw,
  Mail
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Loader2 } from 'lucide-react';

export const PersonalSettingsManager: React.FC = () => {
  const { alert } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  
  const [settings, setSettings] = useState({
    notifications_email: true,
    notifications_push: true,
    theme: 'light',
    language: 'vi',
    high_contrast: false,
    auto_refresh: true,
  });

  const handleSave = async () => {
    setSaving(true);
    setTimeout(async () => {
      setSaving(false);
      toast({
        title: 'Cập nhật Cài đặt',
        message: 'Cài đặt của bạn đã được đồng bộ hóa trên tất cả các thiết bị hoạt động.',
        variant: 'success'
      });
    }, 800);
  };

  const [toggling, setToggling] = useState<string | null>(null);

  const handleToggle = async (key: string) => {
    if (toggling) return;
    setToggling(key);
    
    const newValue = !settings[key as keyof typeof settings];
    
    // Simulate API call for the toggle
    setTimeout(() => {
       setSettings(prev => ({...prev, [key]: newValue}));
       setToggling(null);
       toast({
         title: 'Đã lưu thay đổi',
         message: `Tùy chọn đã được cập nhật thành công.`,
         variant: 'success'
       });
    }, 600);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <PageHeader 
        title={t('settings' as any) || "Cài đặt tài khoản"}
        description="Cấu hình môi trường bảng điều khiển và các giao thức thông báo của bạn."
        portalName="TÀI KHOẢN"
      >
        <div className="flex space-x-4">
           <button 
             onClick={() => setSettings({
                notifications_email: true,
                notifications_push: true,
                theme: 'light',
                language: 'vi',
                high_contrast: false,
                auto_refresh: true,
             })}
             className="h-12 border border-[#F0F0F0] font-bold font-sans uppercase text-[10px] tracking-widest px-8 min-w-[140px] rounded-xl text-[#8C8C8C] hover:text-[#262626] hover:bg-gray-50 transition-all flex items-center justify-center bg-white shadow-sm"
           >
              <RotateCcw size={18} className="mr-2" />
              Đặt lại
           </button>
           <button 
             onClick={handleSave} 
             disabled={saving} 
             className="h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 min-w-[140px] rounded-xl shadow-lg shadow-[#4680FF]/15 transition-all active:scale-95 flex items-center justify-center"
           >
              <Save size={18} className="mr-2" />
              {saving ? 'Đang lưu...' : t('save_changes' as any) || 'Lưu Thay đổi'}
           </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
           <Card className="p-8 border-[#F0F0F0] space-y-8 h-full flex flex-col rounded-2xl shadow-xl shadow-gray-100/50">
              <div className="flex items-center space-x-3 border-b border-[#F8F9FA] pb-6">
                 <div className="w-10 h-10 bg-[#F8F9FA] rounded-none flex items-center justify-center text-[#262626]">
                    <Eye size={20} />
                 </div>
                 <div>
                    <h3 className="text-sm font-bold font-sans text-[#262626] uppercase tracking-widest">Thiết kế Giao diện</h3>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-wider">Tùy chỉnh diện mạo trực quan</p>
                 </div>
              </div>

              <div className="space-y-6">
                 <div className="flex items-center justify-between p-6 bg-[#F8F9FA] rounded-none border border-[#F0F0F0] hover:border-[#4680FF]/30 transition-all">
                    <div className="flex items-center space-x-4">
                       <div className="p-3 bg-white rounded-none shadow-sm">
                          {settings.theme === 'light' ? <Sun size={20} className="text-amber-500" /> : <Moon size={20} className="text-[#4680FF]" />}
                       </div>
                       <div>
                          <p className="text-[11px] font-bold font-sans text-[#262626] uppercase">Cân bằng Môi trường</p>
                          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase">Chuyển đổi giữa chế độ Sáng và Tối</p>
                       </div>
                    </div>
                    <select 
                      value={settings.theme}
                      onChange={e => setSettings({...settings, theme: e.target.value})}
                      className="bg-white border border-[#F0F0F0] rounded-none px-4 py-2 text-[10px] font-bold font-sans uppercase outline-none"
                    >
                       <option value="light">Ánh sáng (Sáng)</option>
                       <option value="dark">Mặt trăng (Tối)</option>
                    </select>
                 </div>

                 <div className="flex items-center justify-between p-6 bg-[#F8F9FA] rounded-none border border-[#F0F0F0] hover:border-[#4680FF]/30 transition-all">
                    <div className="flex items-center space-x-4">
                       <div className="p-3 bg-white rounded-none shadow-sm">
                          <Languages size={20} className="text-emerald-500" />
                       </div>
                       <div>
                          <p className="text-[11px] font-bold font-sans text-[#262626] uppercase">Ngôn ngữ Hệ thống</p>
                          <p className="text-[10px] font-bold text-[#8C8C8C] uppercase">Ngôn ngữ hiển thị của ứng dụng</p>
                       </div>
                    </div>
                    <select 
                      value={settings.language}
                      onChange={e => setSettings({...settings, language: e.target.value})}
                      className="bg-white border border-[#F0F0F0] rounded-none px-4 py-2 text-[10px] font-bold font-sans uppercase outline-none"
                    >
                       <option value="vi">Tiếng Việt</option>
                       <option value="en">English (US)</option>
                    </select>
                 </div>
              </div>
           </Card>

            <Card className="p-8 border-[#F0F0F0] space-y-8 h-full flex flex-col rounded-2xl shadow-xl shadow-gray-100/50">
              <div className="flex items-center space-x-3 border-b border-[#F8F9FA] pb-6">
                 <div className="w-10 h-10 bg-[#F8F9FA] rounded-none flex items-center justify-center text-[#4680FF]">
                    <Bell size={20} />
                 </div>
                 <div>
                    <h3 className="text-sm font-bold font-sans text-[#262626] uppercase tracking-widest">Kênh Thông báo</h3>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-wider">Cấu hình khả năng nhận cảnh báo</p>
                 </div>
              </div>

              <div className="space-y-4 flex-1">
                 {[
                   { key: 'notifications_email', label: 'Thư điện tử (SMTP)', icon: <Mail size={16} className="text-blue-400" />, desc: 'Báo cáo hàng tuần & tóm tắt bảo mật' },
                   { key: 'notifications_push', label: 'Thông báo Đẩy', icon: <Smartphone size={16} className="text-purple-400" />, desc: 'Cảnh báo tức thời trên trình duyệt' },
                   { key: 'auto_refresh', label: 'Làm mới Tự động', icon: <RotateCcw size={16} className="text-emerald-400" />, desc: 'Tự động cập nhật dữ liệu giám sát' }
                 ].map(item => (
                   <div key={item.key} className="flex items-center justify-between p-5 hover:bg-[#F8F9FA] rounded-none transition-all border border-transparent hover:border-[#F0F0F0]">
                      <div className="flex items-center space-x-4">
                         <div className="p-2.5 bg-white rounded-none shadow-sm">{item.icon}</div>
                         <div>
                            <p className="text-[10px] font-bold font-sans text-[#262626] uppercase">{item.label}</p>
                            <p className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-tight">{item.desc}</p>
                         </div>
                      </div>
                      <button 
                        onClick={() => handleToggle(item.key)}
                        disabled={toggling === item.key}
                        className={`w-12 h-6 rounded-full transition-all relative flex items-center justify-center ${settings[item.key as keyof typeof settings] ? 'bg-emerald-500' : 'bg-[#E0E0E0]'} ${toggling === item.key ? 'opacity-70' : ''}`}
                      >
                         {toggling === item.key ? (
                            <Loader2 size={12} className="text-white animate-spin" />
                         ) : (
                            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${settings[item.key as keyof typeof settings] ? 'left-7' : 'left-1'}`} />
                         )}
                      </button>
                   </div>
                 ))}
              </div>
           </Card>
      </div>
    </div>
  );
};
