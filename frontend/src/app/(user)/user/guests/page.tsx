'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { useForm } from 'react-hook-form';
import { 
  UserPlus, 
  Users, 
  Calendar, 
  Clock, 
  MapPin, 
  QrCode, 
  Trash2, 
  ExternalLink, 
  Mail, 
  ShieldCheck, 
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  Search
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card } from '@/components/shared/Card';
import { Table } from '@/components/shared/Table';
import { Badge } from '@/components/shared/Badge';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { useToast } from '@/components/shared/Toast';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useAuth } from '@/modules/auth/AuthContext';
import apiClient from '@/lib/api-client';
import { Pagination } from '@/components/shared/Pagination';

interface GuestInvite {
  _id: string;
  guest_name: string;
  guest_email: string;
  sponsor_id: string;
  valid_from: string;
  valid_to: string;
  zone_ids: string[];
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  token: string;
  createdAt: string;
}

interface Zone {
  id: string;
  zone_name: string;
}

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function GuestSponsorshipPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedInvite, setSelectedInvite] = useState<GuestInvite | null>(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteStep, setInviteStep] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: response, mutate, isLoading: isInvitesLoading } = useSWR(`/guests/my-invites?page=${currentPage}&limit=10`, fetcher);
  const invites = response?.data || [];
  const meta = response?.meta || { total: 0, totalPages: 1 };
  const { data: zones } = useSWR('/zones', fetcher);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      guest_name: '',
      guest_email: '',
      valid_from: new Date().toISOString().split('T')[0],
      valid_to: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      zone_ids: [] as string[]
    }
  });

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
      // Ensure zone_ids is an array if multiple selected
      const payload = {
        ...data,
        valid_from: new Date(data.valid_from).toISOString(),
        valid_to: new Date(data.valid_to).toISOString(),
      };

      await apiClient.post('/guests/invite', payload);
      
      toast({
        title: 'BẢO LÃNH THÀNH CÔNG',
        message: `Mã QR truy cập đã được cấp cho ${data.guest_name}.`,
        variant: 'success'
      });
      
      setIsInviteModalOpen(false);
      reset();
      mutate();
    } catch (e: any) {
      toast({
        title: 'LỖI CẤP PHÉP',
        message: e.response?.data?.message || 'Không thể tạo bản ghi bảo lãnh khách.',
        variant: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn thu hồi quyền truy cập của khách ${name}?`)) return;
    
    try {
      await apiClient.patch(`/guests/${id}/revoke`);
      toast({
        title: 'ĐÃ THU HỒI',
        message: `Quyền truy cập của ${name} đã bị vô hiệu hóa tức thì.`,
        variant: 'success'
      });
      mutate();
    } catch (e) {
      toast({
        title: 'LỖI THU HỒI',
        message: 'Không thể thu hồi mã QR vào lúc này.',
        variant: 'error'
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return <Badge variant="success">ĐANG HIỆU LỰC</Badge>;
      case 'EXPIRED': return <Badge variant="neutral">HẾT HẠN</Badge>;
      case 'REVOKED': return <Badge variant="danger">ĐÃ THU HỒI</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const columns = [
    {
      header: 'Khách mời',
      accessor: (invite: GuestInvite) => (
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-[#F0F4FF] text-[#4680FF] flex items-center justify-center font-bold text-xs">
            {invite.guest_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-[#262626] text-sm uppercase">{invite.guest_name}</p>
            <p className="text-[10px] text-gray-400 font-medium">{invite.guest_email}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Thời hạn',
      accessor: (invite: GuestInvite) => (
        <div className="flex flex-col text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
          <div className="flex items-center">
            <Calendar size={10} className="mr-1 text-[#4680FF]" /> {new Date(invite.valid_from).toLocaleDateString()}
          </div>
          <div className="flex items-center mt-1">
            <Clock size={10} className="mr-1 text-red-400" /> {new Date(invite.valid_to).toLocaleDateString()}
          </div>
        </div>
      )
    },
    {
      header: 'Trạng thái',
      accessor: (invite: GuestInvite) => getStatusBadge(invite.status)
    },
    {
      header: 'Vùng được phép',
      accessor: (invite: GuestInvite) => (
        <div className="flex flex-wrap gap-1">
          {invite.zone_ids.map(zid => {
            const zone = (zones as Zone[])?.find((z: Zone) => z.id === zid);
            return (
              <span key={zid} className="px-1.5 py-0.5 bg-gray-50 border border-gray-100 text-[8px] font-black text-gray-400 uppercase">
                {zone?.zone_name || zid}
              </span>
            );
          })}
        </div>
      )
    },
    {
      header: 'Thao tác',
      accessor: (invite: GuestInvite) => (
        <div className="flex items-center space-x-2">
          {invite.status === 'ACTIVE' ? (
            <>
              <Button 
                variant="secondary" 
                size="sm" 
                className="h-8 w-8 p-0 border-[#4680FF] text-[#4680FF] hover:bg-[#F0F4FF]"
                onClick={() => {
                  setSelectedInvite(invite);
                  setIsQRModalOpen(true);
                }}
              >
                <QrCode size={14} />
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                className="h-8 w-8 p-0 border-red-500 text-red-500 hover:bg-red-50"
                onClick={() => handleRevoke(invite._id, invite.guest_name)}
              >
                <Trash2 size={14} />
              </Button>
            </>
          ) : (
            <Badge variant="neutral" className="text-gray-300">N/A</Badge>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-700">
      <PageHeader 
        title="Bảo lãnh Khách & Thẻ tạm"
        description="Quản lý và cấp quyền truy cập tạm thời cho đối tác, khách thăm quan và nhà thầu."
        portalName="CỔNG NGƯỜI DÙNG"
      >
        <Button 
          onClick={() => setIsInviteModalOpen(true)}
          className="h-12 bg-[#262626] hover:bg-black text-white px-8 rounded-none font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-gray-200"
        >
          <UserPlus size={16} className="mr-2" />
          Tạo mã Khách mới
        </Button>
      </PageHeader>

      {/* Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:border-[#4680FF]/30 transition-all group p-6">
           <div className="flex items-center justify-between">
              <div className="space-y-4">
                 <div className="w-10 h-10 bg-[#F0F4FF] rounded-none flex items-center justify-center text-[#4680FF]">
                    <Users size={20} />
                 </div>
                 <div>
                    <h4 className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Tổng số khách bảo lãnh</h4>
                    <p className="text-3xl font-bold text-[#262626] mt-1">{meta.total}</p>
                 </div>
              </div>
              <ExternalLink size={20} className="text-[#BFBFBF] group-hover:text-[#4680FF] transition-colors" />
           </div>
        </Card>
        <Card className="hover:border-emerald-500/30 transition-all group p-6 border-l-4 border-l-emerald-500">
           <div className="flex items-center justify-between">
              <div className="space-y-4">
                 <div className="w-10 h-10 bg-emerald-50 rounded-none flex items-center justify-center text-emerald-600">
                    <ShieldCheck size={20} />
                 </div>
                 <div>
                    <h4 className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Trang hiện tại</h4>
                    <p className="text-3xl font-bold text-[#262626] mt-1">{meta.page}</p>
                 </div>
              </div>
              <div className="h-12 w-12 border-2 border-emerald-50 flex items-center justify-center rounded-full text-[10px] font-black text-emerald-300">
                {meta.totalPages > 0 ? Math.round((meta.page / meta.totalPages) * 100) : 0}%
              </div>
           </div>
        </Card>
        <Card className="bg-blue-50/50 p-6 flex items-center space-x-4 border-dashed border-blue-200">
           <AlertCircle size={32} className="text-[#4680FF] opacity-30" />
           <p className="text-[9px] font-bold text-blue-800 uppercase leading-relaxed tracking-tight">
             LƯU Ý: Khách truy cập bằng mã QR chỉ có hiệu lực tại các cửa hỗ trợ đầu đọc mã vạch. Vui lòng hướng dẫn khách quét đúng vị trí Camera.
           </p>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
           <div className="flex items-center space-x-3">
              <Calendar size={16} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold text-[#262626] uppercase tracking-[0.2em] italic">Danh sách Khách mời do bạn bảo lãnh</h3>
           </div>
        </div>

        <div className="bg-white border border-[#F0F0F0] shadow-sm">
           <Table 
              columns={columns} 
              data={invites || []} 
              isLoading={isInvitesLoading} 
           />
           
           {!isInvitesLoading && meta.totalPages > 1 && (
             <div className="px-6 py-4 border-t border-[#F0F0F0]">
               <Pagination 
                 currentPage={currentPage}
                 totalPages={meta.totalPages}
                 onPageChange={setCurrentPage}
                 totalItems={meta.total}
                 itemsPerPage={10}
               />
             </div>
           )}
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="BẢO LÃNH TRUY CẬP KHÁCH"
        footer={null} // Footer is now part of the form
      >
        <div className="space-y-5">
          <div className="mb-8">
            <h3 className="text-xl font-black text-[#262626] uppercase italic">Bảo lãnh Khách mới</h3>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-2 border-l-2 border-[#4680FF] pl-3">Quy trình cấp mã QR Truy cập Tạm thời</p>
          </div>

          <div className="flex items-center space-x-4 mb-8">
            {[1, 2].map(s => (
               <div key={s} className="flex items-center">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${inviteStep >= s ? 'bg-[#4680FF] text-white shadow-md shadow-blue-100' : 'bg-white text-[#BFBFBF] border border-[#F0F0F0]'}`}>
                     {s}
                  </div>
                  <span className={`text-[9px] font-bold uppercase tracking-widest ml-2 ${inviteStep >= s ? 'text-[#4680FF]' : 'text-[#BFBFBF]'}`}>
                     {s === 1 ? 'Thông tin' : 'Hạn mức'}
                  </span>
                  {s === 1 && <div className="w-8 h-px bg-[#F0F0F0] mx-4" />}
               </div>
            ))}
          </div>
          
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {inviteStep === 1 ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <FormField label="Họ và Tên Khách" required>
                   <Input {...register('guest_name', { required: true })} placeholder="VD: Nguyễn Văn A" />
                </FormField>
                <FormField label="Địa chỉ Email" required>
                   <Input {...register('guest_email', { required: true })} type="email" placeholder="khach@congty.com" />
                </FormField>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="grid grid-cols-2 gap-4">
                   <FormField label="Ngày Bắt đầu">
                      <Input {...register('valid_from')} type="date" />
                   </FormField>
                   <FormField label="Ngày Kết thúc">
                      <Input {...register('valid_to')} type="date" />
                   </FormField>
                </div>
                <FormField label="Vùng Truy cập được phép">
                   <div className="grid grid-cols-2 gap-2 mt-2">
                      {(zones as Zone[])?.map((z: any) => (
                         <label key={z.id} className="flex items-center p-3 border border-gray-100 bg-gray-50 hover:bg-white cursor-pointer transition-all">
                            <input 
                              type="checkbox" 
                              value={z.id} 
                              {...register('zone_ids')}
                              className="w-4 h-4 border-gray-300 text-[#4680FF] focus:ring-[#4680FF]"
                            />
                            <span className="ml-3 text-[10px] font-bold text-gray-500 uppercase">{z.zone_name}</span>
                         </label>
                      ))}
                   </div>
                </FormField>
              </div>
            )}
            
            <div className="pt-6 border-t border-gray-100 flex space-x-3">
               <Button variant="ghost" className="flex-1 h-12 text-[10px] font-bold uppercase tracking-widest" onClick={() => inviteStep === 1 ? setIsInviteModalOpen(false) : setInviteStep(1)}>
                  {inviteStep === 1 ? 'Hủy bỏ' : 'Quay lại'}
               </Button>
               <Button 
                 type="button"
                 className="flex-[2] h-12 bg-[#4680FF] text-white text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-blue-500/20"
                 onClick={() => inviteStep === 1 ? setInviteStep(2) : handleSubmit(onSubmit)()}
                 disabled={isSubmitting}
               >
                  {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : (inviteStep === 2 ? <CheckCircle2 size={16} /> : <ExternalLink size={16} />)}
                  <span className="ml-2">{isSubmitting ? 'Đang cấp phép...' : (inviteStep === 2 ? 'Xác nhận Mời' : 'Tiếp tục')}</span>
               </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* QR Code Modal */}
      <Modal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        title="MÃ QR TRUY CẬP TẠM THỜI"
      >
        {selectedInvite && (
          <div className="flex flex-col items-center py-6 space-y-8 animate-in zoom-in-95 duration-300">
            <div className="mb-8">
            <h3 className="text-xl font-black text-[#262626] uppercase italic">Mã QR Truy cập</h3>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-2 border-l-2 border-emerald-500 pl-3">Dành cho: <span className="text-[#262626]">{selectedInvite?.guest_name}</span></p>
          </div>

          <div className="p-8 bg-white border-2 border-dashed border-gray-100 relative group">
             <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
             <div className="relative z-10 flex flex-col items-center">
                <div className="p-4 bg-white shadow-2xl mb-6">
                   <QRCodeSVG 
                      value={selectedInvite?.token || ''} 
                      size={200}
                      level="H"
                      includeMargin={true}
                   />
                </div>
                <div className="text-center space-y-4">
                   <div className="space-y-1">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Hiệu lực đến</p>
                      <p className="text-sm font-black text-emerald-600 font-mono italic">{selectedInvite ? new Date(selectedInvite.valid_to).toLocaleString() : ''}</p>
                   </div>
                   <div className="p-4 bg-gray-50 border border-gray-100 rounded-none flex items-start space-x-3">
                      <ShieldCheck size={18} className="text-[#4680FF] shrink-0 mt-0.5" />
                      <p className="text-[9px] font-bold text-gray-500 leading-relaxed uppercase tracking-tight text-left">
                         Vui lòng quét mã này tại bất kỳ thiết bị đầu cuối SAMS nào. Quyền truy cập bị giới hạn trong các vùng đã chỉ định.
                      </p>
                   </div>
                </div>
             </div>
          </div>
          
          <div className="mt-8 flex space-x-3">
             <Button variant="ghost" className="flex-1 h-12 text-[10px] font-bold uppercase tracking-widest" onClick={() => setIsQRModalOpen(false)}>Đóng</Button>
             <Button 
               className="flex-[2] h-12 bg-black text-white text-[10px] font-bold uppercase tracking-widest shadow-xl"
               onClick={() => {
                 const svg = document.querySelector('svg');
                 if (svg) {
                    const svgData = new XMLSerializer().serializeToString(svg);
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    const img = new Image();
                    img.onload = () => {
                       canvas.width = img.width;
                       canvas.height = img.height;
                       ctx?.drawImage(img, 0, 0);
                       const pngFile = canvas.toDataURL('image/png');
                       const downloadLink = document.createElement('a');
                       downloadLink.download = `SAMS-QR-${selectedInvite?.guest_name}.png`;
                       downloadLink.href = `${pngFile}`;
                       downloadLink.click();
                    };
                    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
                 }
               }}
             >
                <Download size={16} className="mr-2" /> Tải về PNG
             </Button>
          </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
