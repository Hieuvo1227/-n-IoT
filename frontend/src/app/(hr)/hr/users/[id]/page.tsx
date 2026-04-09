'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, History, ShieldAlert, CheckCircle2, ShieldOff, Loader2, Edit3, Save, X } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import apiClient from '@/lib/api-client';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function HrUserHistoryPage() {
  const { id } = useParams();
  const router = useRouter();
  const { t } = useTranslation();
  
  const [user, setUser] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    department: '',
    status: '',
  });

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch User Info & Access Logs in parallel
        const [userRes, logsRes] = await Promise.all([
          apiClient.get(`/users/${id}`),
          apiClient.get(`/access-logs/user/${id}`)
        ]);
        const userData = userRes.data;
        setUser(userData);
        setFormData({
          full_name: userData.full_name || '',
          department: userData.department || '',
          status: userData.status || 'ACTIVE'
        });
        setLogs(logsRes.data || []);
      } catch (e) {
        console.error('Failed to fetch user details', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const res = await apiClient.patch(`/users/${id}`, formData);
      setUser(res.data);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update user', error);
      alert('Cập nhật thất bại. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4 text-[#BFBFBF]">
        <Loader2 className="animate-spin h-8 w-8 text-[#4680FF]" />
        <p className="text-[10px] font-bold uppercase tracking-widest">Đang tải hồ sơ...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] space-y-4">
        <ShieldOff size={48} className="text-[#BFBFBF]" />
        <p className="text-sm font-bold text-[#8C8C8C]">Không tìm thấy hồ sơ nhân sự này.</p>
        <button onClick={() => router.back()} className="text-[10px] font-bold uppercase tracking-widest text-[#4680FF] hover:underline">Quay lại</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button & Header */}
      <div className="flex items-center space-x-4 mb-8">
        <button 
          onClick={() => router.back()}
          className="w-10 h-10 bg-white border border-[#F0F0F0] rounded-none flex items-center justify-center text-[#8C8C8C] hover:text-[#4680FF] hover:border-[#4680FF] transition-colors shadow-sm"
        >
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold font-sans tracking-tight text-[#262626]">Hồ sơ & Lịch sử Ra/Vào</h1>
          <p className="text-[11px] font-bold font-sans text-[#8C8C8C] uppercase tracking-widest mt-1">CHI TIẾT NHÂN SỰ: {user.employee_code || user.id}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Info Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6 border-none shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-2">
               <h2 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">Thông tin chung</h2>
               {!isEditing ? (
                 <button onClick={() => setIsEditing(true)} className="text-[#4680FF] bg-blue-50 hover:bg-blue-100 p-1.5 rounded-lg transition-colors flex items-center gap-1">
                   <Edit3 size={12} /> <span className="text-[9px] uppercase font-bold tracking-widest">Sửa</span>
                 </button>
               ) : (
                 <div className="flex items-center gap-2">
                   <button onClick={() => setIsEditing(false)} className="text-[#BFBFBF] bg-gray-50 hover:bg-gray-100 p-1.5 rounded-lg transition-colors flex items-center gap-1">
                     <X size={12} />
                   </button>
                   <button onClick={handleSave} disabled={isSaving} className="text-white bg-[#4680FF] hover:bg-blue-600 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                     {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                     <span className="text-[9px] uppercase font-bold tracking-widest">Lưu</span>
                   </button>
                 </div>
               )}
            </div>
            
            <div className="space-y-4">
              {isEditing ? (
                <>
                  <FormField label="Họ & Tên">
                    <Input value={formData.full_name} onChange={(e) => setFormData({...formData, full_name: e.target.value})} className="bg-[#F8F9FA] border-transparent hover:border-[#F0F0F0]" />
                  </FormField>
                  <FormField label="Phòng ban">
                    <Input value={formData.department} onChange={(e) => setFormData({...formData, department: e.target.value})} className="bg-[#F8F9FA] border-transparent hover:border-[#F0F0F0]" />
                  </FormField>
                  <FormField label="Trạng thái">
                    <Select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="bg-[#F8F9FA] border-transparent hover:border-[#F0F0F0]">
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INACTIVE">INACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </Select>
                  </FormField>
                  <div>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest mb-2">Vị trí / Vai trò (Không cho phép sửa)</p>
                    <p className="text-sm font-bold text-[#BFBFBF]">{user.roles?.map((r: any) => r.role_name).join(', ') || 'Chưa có'}</p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Họ & Tên</p>
                    <p className="text-sm font-bold text-[#262626] mt-1">{user.full_name}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Phòng ban</p>
                    <p className="text-sm font-bold text-[#262626] mt-1">{user.department || 'Chưa cập nhật'}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Vị trí / Vai trò</p>
                    <p className="text-sm font-bold text-[#262626] mt-1">{user.roles?.map((r: any) => r.role_name).join(', ') || 'Chưa có'}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest">Trạng thái</p>
                    <span className={`inline-block mt-1 px-3 py-1 rounded-sm text-[9px] font-bold uppercase tracking-widest ${
                      user.status === 'ACTIVE' ? 'bg-green-50 text-green-600' : 
                      user.status === 'SUSPENDED' ? 'bg-orange-50 text-orange-600' : 'bg-red-50 text-red-600'
                    }`}>
                      {user.status}
                    </span>
                  </div>
                </>
              )}
            </div>
          </Card>

          <Card className="p-6 border-none shadow-sm space-y-6">
            <h2 className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest border-b border-[#F0F0F0] pb-2">Tổng quan Ra/Vào</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#8C8C8C] uppercase tracking-widest">Hợp lệ</span>
                <span className="text-sm font-bold text-[#262626]">{logs.filter(l => l.status === 'GRANTED').length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#8C8C8C] uppercase tracking-widest">Từ chối</span>
                <span className="text-sm font-bold text-[#262626]">{logs.filter(l => l.status === 'DENIED').length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-red-400 uppercase tracking-widest">Rủi ro (High)</span>
                <span className="text-sm font-bold text-red-500">{logs.filter(l => l.risk_assessment?.risk_level === 'HIGH').length}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Access Logs Column */}
        <div className="lg:col-span-2">
          <Card className="p-0 border-none shadow-sm overflow-hidden h-[600px] flex flex-col">
            <div className="p-4 border-b border-[#F0F0F0] bg-[#F8F9FA] flex items-center space-x-3">
              <History size={18} className="text-[#8C8C8C]" />
              <h2 className="text-[10px] font-bold text-[#4680FF] uppercase tracking-widest">Lịch sử quẹt thẻ chi tiết</h2>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-[#F8F9FA] border-b border-[#F0F0F0] shadow-sm z-10">
                  <tr>
                    <th className="px-6 py-4 text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">Thời gian</th>
                    <th className="px-6 py-4 text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">Khu vực</th>
                    <th className="px-6 py-4 text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">Lệnh đóng/mở</th>
                    <th className="px-6 py-4 text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest text-right">Rủi ro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F8F9FA]">
                  {logs.length === 0 ? (
                    <tr><td colSpan={4} className="px-6 py-12 text-center text-[#BFBFBF] text-[11px] uppercase tracking-widest font-bold">Chưa có dữ liệu.</td></tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log._id || Math.random().toString()} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-[11px] font-bold text-[#262626]">{new Date(log.createdAt).toLocaleString('vi-VN')}</span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-[11px] font-bold text-[#262626]">{log.zone_name || 'Không xác định'}</p>
                          <p className="text-[9px] text-[#8C8C8C] mt-1">{log.device_id}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border ${
                            log.status === 'GRANTED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-500 border-red-100'
                          }`}>
                            {log.status}
                          </span>
                          {log.deny_reason && (
                            <p className="text-[9px] text-red-400 mt-1 uppercase tracking-widest font-bold">{log.deny_reason}</p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {log.risk_assessment ? (
                            <>
                              <span className={`text-[11px] font-bold ${log.risk_assessment.risk_level === 'HIGH' ? 'text-red-500' : 'text-[#262626]'}`}>
                                Score: {log.risk_assessment.risk_score}
                              </span>
                              <p className="text-[9px] text-[#8C8C8C] mt-0.5">{log.risk_assessment.risk_level}</p>
                            </>
                          ) : (
                            <span className="text-[9px] font-bold text-[#BFBFBF] uppercase">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
