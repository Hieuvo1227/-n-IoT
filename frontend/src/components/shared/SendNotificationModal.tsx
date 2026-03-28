'use client';

import React, { useState, useEffect } from 'react';
import { Send, Bell, Users, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import { Modal } from './Modal';
import { FormField, Input, Select } from './FormPrimitives';
import { Button } from './Button';
import apiClient from '@/lib/api-client';
import { useToast } from './Toast';

interface SendNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SendNotificationModal: React.FC<SendNotificationModalProps> = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    targetType: 'ALL' as 'ALL' | 'SPECIFIC' | 'DEPARTMENT',
    userIds: [] as string[],
    department: '',
    title: '',
    message: '',
    level: 'INFO' as 'INFO' | 'WARNING' | 'CRITICAL'
  });

  useEffect(() => {
    if (isOpen) {
      if (formData.targetType === 'SPECIFIC') {
        const fetchUsers = async () => {
          try {
            const res = await apiClient.get('/users');
            setUsers(res.data.data);
          } catch (err) {
            console.error('Failed to fetch users', err);
          }
        };
        fetchUsers();
      } else if (formData.targetType === 'DEPARTMENT') {
        const fetchDepts = async () => {
          try {
            const res = await apiClient.get('/users/departments');
            setDepartments(res.data);
            if (res.data.length > 0 && !formData.department) {
              setFormData(prev => ({ ...prev, department: res.data[0].name }));
            }
          } catch (err) {
            console.error('Failed to fetch departments', err);
          }
        };
        fetchDepts();
      }
    }
  }, [isOpen, formData.targetType]);

  const handleSubmit = async (e: React.FormEvent) => {
    // ... logic remains same, but uses expanded formData
    e.preventDefault();
    setLoading(true);
    try {
      await apiClient.post('/notifications/send', formData);
      toast({
        title: 'Thông báo đã được gửi',
        message: formData.targetType === 'ALL' 
          ? 'Thông báo đã được phát sóng toàn hệ thống.' 
          : formData.targetType === 'DEPARTMENT'
          ? `Thông báo đã được gửi tới phòng ban: ${formData.department}`
          : 'Thông báo đã được gửi tới các nhân sự được chọn.',
        variant: 'success'
      });
      onClose();
      setFormData({
        targetType: 'ALL',
        userIds: [],
        department: '',
        title: '',
        message: '',
        level: 'INFO'
      });
    } catch (err) {
      toast({ title: 'Lỗi gửi thông báo', message: 'Vui lòng kiểm tra lại nội dung.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Khởi tạo Thông báo Hệ thống"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Đối tượng">
              <Select
                value={formData.targetType}
                onChange={(e) => setFormData({ ...formData, targetType: e.target.value as any })}
                className="h-12 bg-[#F8F9FA] border-none font-bold text-[10px] uppercase tracking-widest"
              >
                <option value="ALL">Toàn bộ hệ thống</option>
                <option value="DEPARTMENT">Theo phòng ban</option>
                <option value="SPECIFIC">Nhân sự cụ thể</option>
              </Select>
            </FormField>

            <FormField label="Mức độ ưu tiên">
              <Select
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: e.target.value as any })}
                className="h-12 bg-[#F8F9FA] border-none font-bold text-[10px] uppercase tracking-widest"
              >
                <option value="INFO">Thông tin (Info)</option>
                <option value="WARNING">Cảnh báo (Warning)</option>
                <option value="CRITICAL">Khẩn cấp (Critical)</option>
              </Select>
            </FormField>
          </div>

          {formData.targetType === 'DEPARTMENT' && (
            <FormField label="Chọn phòng ban">
              <Select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="h-12 bg-[#F8F9FA] border-none font-bold text-[11px] uppercase"
              >
                {departments.length > 0 ? (
                  departments.map(dept => (
                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                  ))
                ) : (
                  <option value="">Không có phòng ban khả dụng</option>
                )}
              </Select>
            </FormField>
          )}

          {formData.targetType === 'SPECIFIC' && (
            <FormField label="Chọn nhân sự">
              <div className="max-h-40 overflow-y-auto border border-[#F0F0F0] p-2 space-y-1 bg-[#F8F9FA]">
                {users.map(user => (
                  <label key={user.id} className="flex items-center space-x-2 p-2 hover:bg-white transition-colors cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={formData.userIds.includes(user.id)}
                      onChange={(e) => {
                        const newIds = e.target.checked
                          ? [...formData.userIds, user.id]
                          : formData.userIds.filter(id => id !== user.id);
                        setFormData({ ...formData, userIds: newIds });
                      }}
                      className="w-4 h-4 text-[#4680FF] rounded-none focus:ring-0"
                    />
                    <span className="text-[11px] font-bold text-[#262626] group-hover:text-[#4680FF] transition-colors">
                      {user.full_name} ({user.roles?.[0]?.role_name || 'USER'})
                    </span>
                  </label>
                ))}
              </div>
            </FormField>
          )}

          <FormField label="Tiêu đề thông cáo">
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Vd: Bảo trì hệ thống khẩn cấp"
              required
              className="h-12 bg-[#F8F9FA] border-none font-bold px-4"
            />
          </FormField>

          <FormField label="Nội dung chi tiết">
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Nhập nội dung thông báo tại đây..."
              required
              rows={4}
              className="w-full bg-[#F8F9FA] border-none font-bold text-sm p-4 outline-none focus:ring-1 focus:ring-[#4680FF]/30 transition-all"
            />
          </FormField>
        </div>

        <div className="pt-4">
          <Button
            type="submit"
            isLoading={loading}
            className="w-full h-12 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold font-sans uppercase text-[10px] tracking-widest rounded-none shadow-lg shadow-[#4680FF]/15 transition-all flex items-center justify-center space-x-2"
          >
            <Send size={16} />
            <span>Phát hành Thông báo</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
};
