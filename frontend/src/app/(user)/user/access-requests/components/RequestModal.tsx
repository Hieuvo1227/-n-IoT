'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/shared/Modal';
import { FormField, Select, Input } from '@/components/shared/FormPrimitives';
import { Button } from '@/components/shared/Button';
import { useToast } from '@/components/shared/Toast';
import apiClient from '@/lib/api-client';
import { Loader2, Send } from 'lucide-material';

interface RequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const RequestModal: React.FC<RequestModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { toast } = useToast();
  const [zones, setZones] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    zone_id: '',
    reason: '',
  });

  useEffect(() => {
    if (isOpen) {
      fetchZones();
    }
  }, [isOpen]);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/zones', { params: { limit: 100 } });
      setZones(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch zones', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.zone_id || !formData.reason) {
      return toast({ title: 'THIẾU THÔNG TIN', message: 'Vui lòng chọn khu vực và nhập lý do.', variant: 'error' });
    }

    setSubmitting(true);
    try {
      await apiClient.post('/access-requests', formData);
      toast({
        title: 'GỬI YÊU CẦU THÀNH CÔNG',
        message: 'Yêu cầu của bạn đã được gửi tới quản trị viên.',
        variant: 'success'
      });
      onSuccess();
      setFormData({ zone_id: '', reason: '' });
    } catch (error: any) {
      toast({
        title: 'LỖI',
        message: error.response?.data?.message || 'Không thể gửi yêu cầu.',
        variant: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="YÊU CẦU QUYỀN TRUY CẬP CƠ SỞ">
      <form onSubmit={handleSubmit} className="space-y-6 pt-4">
        <FormField label="CHỌN KHU VỰC CẦN TRUY CẬP">
          <Select 
            value={formData.zone_id}
            onChange={(e) => setFormData({ ...formData, zone_id: e.target.value })}
            disabled={loading}
          >
            <option value="">-- Chọn khu vực --</option>
            {zones.map(z => (
              <option key={z.id} value={z.id}>{z.zone_name} (Rủi ro: {z.risk_level})</option>
            ))}
          </Select>
        </FormField>

        <FormField label="LÝ DO TRUY CẬP">
          <textarea
            className="w-full min-h-[100px] bg-[#F8F9FA] border border-[#F0F0F0] p-4 text-xs font-bold font-sans uppercase focus:ring-1 focus:ring-[#4680FF] outline-none"
            placeholder="Ví dụ: Cần kiểm tra thiết bị định kỳ..."
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
          />
        </FormField>

        <div className="flex justify-end space-x-3 pt-4 border-t border-[#F0F0F0]">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>HỦY BỎ</Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} className="mr-2" />}
            GỬI YÊU CẦU
          </Button>
        </div>
      </form>
    </Modal>
  );
};
