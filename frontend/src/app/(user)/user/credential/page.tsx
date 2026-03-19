'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldAlert, RefreshCw, Key, ArrowLeft, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useAuth } from '@/modules/auth/AuthContext';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import apiClient from '@/lib/api-client';

export default function UserCredentialPage() {
  const { user } = useAuth();
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [token, setToken] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);
  const [processing, setProcessing] = useState(false);
  const [extendedToken, setExtendedToken] = useState('');
  const [selectedDuration, setSelectedDuration] = useState(2);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRequestingExtended, setIsRequestingExtended] = useState(false);

  const generateToken = async () => {
    try {
      const res = await apiClient.get('/auth/qr-token');
      setToken(res.data.token);
      setTimeLeft(res.data.expires_in || 30);
    } catch (e) {
      // If API fails (e.g. server down), show empty state
      console.error('QR token generation failed', e);
      setToken('');
    }
  };

  useEffect(() => {
    generateToken();
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          generateToken();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [user]);

  const handleReportLost = async () => {
    const isConfirmed = await confirm({
      title: 'Xác nhận báo mất thẻ',
      message: 'Hành động này sẽ vô hiệu hóa tức thì thẻ RFID vật lý đang gắn với tài khoản của bạn. Bạn không thể dùng thẻ đó để ra vào nữa. Bạn có chắc chắn muốn tiếp tục?',
      type: 'danger',
      confirmText: 'Vô hiệu hóa ngay'
    });

    if (isConfirmed) {
      setProcessing(true);
      try {
        const res = await apiClient.post('/users/me/report-lost-card');
        toast({
          title: 'Báo mất thành công',
          message: res.data?.message || 'Thẻ của bạn đã được vô hiệu hóa. Vui lòng liên hệ bộ phận HR để cấp thẻ mới.',
          variant: 'success'
        });
      } catch (e: any) {
        toast({
          title: 'Thao tác thất bại',
          message: e?.response?.data?.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.',
          variant: 'error'
        });
      } finally {
        setProcessing(false);
      }
    }
  };

  const handleRequestExtendedQr = async () => {
    setIsRequestingExtended(true);
    try {
      const res = await apiClient.get(`/auth/qr-extended?hours=${selectedDuration}`);
      setExtendedToken(res.data.token);
      setIsModalOpen(true);
      toast({
        title: 'Yêu cầu thành công',
        message: `Mã QR thời hạn ${selectedDuration}h đã được tạo và báo cáo tới Admin.`,
        variant: 'success'
      });
    } catch (e: any) {
      toast({
        title: 'Yêu cầu thất bại',
        message: e?.response?.data?.message || 'Không thể tạo mã QR dài hạn.',
        variant: 'error'
      });
    } finally {
      setIsRequestingExtended(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500 pb-10">
      <PageHeader 
        title={t('smart_card' as any) || "Digital Credential"}
        description="Smart virtual card interface. Present this code to any optical scanner for identity verification."
        portalName="USER PORTAL"
      />

      <div className="relative group">
        <div className="absolute inset-0 bg-indigo-500 rounded-none blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>
        <div className="relative bg-white border border-gray-100 rounded-none p-10 shadow-2xl shadow-indigo-100/50 flex flex-col items-center space-y-8">
          <div className="p-4 bg-gray-50 rounded-none border border-gray-100 shadow-inner">
            {token ? (
              <QRCodeSVG value={token} size={200} level="H" includeMargin={false} />
            ) : (
              <div className="w-[200px] h-[200px] flex items-center justify-center">
                <Loader2 className="animate-spin text-gray-300" size={40} />
              </div>
            )}
          </div>

          <div className="w-full space-y-4">
            <div className="flex items-center justify-between text-[10px] font-bold font-sans uppercase tracking-widest px-2">
              <span className="text-gray-400">Tự động làm mới sau</span>
              <span className="text-indigo-600 flex items-center">
                <RefreshCw size={10} className="mr-1 animate-spin-slow" />
                {timeLeft} giây
              </span>
            </div>
            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-600 transition-all duration-1000 ease-linear"
                style={{ width: `${(timeLeft / 30) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 rounded-none p-6 border border-amber-100/50 flex space-x-4">
        <div className="p-2 bg-amber-100 text-amber-600 rounded-none h-fit">
          <Info size={20} />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold text-amber-900 uppercase tracking-tight">An toàn & Bảo mật</p>
          <p className="text-[11px] text-amber-700 leading-relaxed font-medium">
            Mã QR này được mã hóa và chỉ có hiệu lực trong vòng 30 giây. Không chia sẻ ảnh chụp màn hình mã QR với người khác.
          </p>
        </div>
      </div>

      <div className="pt-4 space-y-4">
        <div className="p-6 border border-indigo-100 bg-indigo-50/30 space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-5 translate-x-2 -translate-y-2 group-hover:opacity-10 transition-opacity">
            <Key size={80} />
          </div>
          
          <div className="flex items-center space-x-2 text-indigo-900">
            <Key size={16} className="text-indigo-600" />
            <span className="text-xs font-bold uppercase tracking-widest font-sans">Quyền truy cập đặc biệt</span>
          </div>
          
          <p className="text-[11px] text-indigo-700/80 leading-relaxed font-medium">
            Trong các trường hợp cần duy trì quyền truy cập lâu hơn (ví dụ: Tiếp khách, Làm việc ngoài giờ), bạn có thể yêu cầu mã QR thời hạn dài. 
            <span className="block mt-1 font-bold text-indigo-900 underline decoration-indigo-200">Lưu ý: Hành động này sẽ được ghi nhật ký và báo cáo tự động cho Admin.</span>
          </p>

          <div className="flex space-x-3 pt-2">
            <select 
              className="flex-1 bg-white border border-indigo-100 text-[11px] font-bold px-3 py-2 outline-none focus:ring-1 focus:ring-indigo-500 appearance-none"
              value={selectedDuration}
              onChange={(e) => setSelectedDuration(Number(e.target.value))}
            >
              <option value={2}>Thời hạn 2 Giờ</option>
              <option value={4}>Thời hạn 4 Giờ</option>
            </select>
            <Button 
              className="flex-1 rounded-none text-[10px] font-bold uppercase tracking-widest h-10 px-4"
              onClick={handleRequestExtendedQr}
              disabled={isRequestingExtended}
            >
              {isRequestingExtended ? <Loader2 size={16} className="animate-spin" /> : 'Yêu cầu mã QR'}
            </Button>
          </div>
        </div>

        <Button 
          variant="ghost" 
          className="w-full text-red-500 hover:bg-red-50 h-14 rounded-none font-bold font-sans uppercase tracking-widest text-[10px] border border-red-100/30"
          onClick={handleReportLost}
          disabled={processing}
        >
          <ShieldAlert size={18} className="mr-2" />
          {processing ? 'Đang xử lý...' : 'Báo mất thẻ vật lý'}
        </Button>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Mã QR Truy cập Đặc biệt"
      >
        <div className="flex flex-col items-center space-y-6 py-6 font-sans">
          <div className="p-10 bg-white border-2 border-dashed border-indigo-100 shadow-inner">
            <QRCodeSVG value={extendedToken} size={240} level="H" />
          </div>

          <div className="w-full space-y-4">
            <div className="flex items-center justify-center space-x-2 py-2 px-4 bg-amber-50 border border-amber-100 text-amber-700 rounded-none">
              <ShieldAlert size={14} className="animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-tighter">Reported to Admin Desk</span>
            </div>

            <p className="text-[11px] text-gray-500 text-center px-4 leading-relaxed font-medium">
                Mã QR này có hiệu lực trong vòng <span className="font-bold text-indigo-600">{selectedDuration} giờ</span>. 
                Vui lòng không tắt màn hình này hoặc chụp ảnh lại. Hệ thống đã ghi nhận yêu cầu từ tài khoản: <span className="font-bold text-gray-900 italic">@{user?.full_name}</span>.
            </p>

            <Button 
                variant="primary" 
                className="w-full rounded-none"
                onClick={() => setIsModalOpen(false)}
            >
                ĐÓNG
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
