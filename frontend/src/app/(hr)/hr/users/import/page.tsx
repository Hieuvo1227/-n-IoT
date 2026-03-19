'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2, 
  ArrowLeft,
  Users,
  Info
} from 'lucide-react';
import Link from 'next/link';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';

interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: { row: number; reason: string }[];
}

export default function UserImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
      setResult(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/users/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data);
      setFile(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Lỗi hệ thống khi tải file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center space-x-2 mb-2">
        <Link href="/hr/users" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft size={16} className="text-[#8C8C8C]" />
        </Link>
        <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-[0.2em]">Personnel Management</span>
      </div>

      <PageHeader 
        title="Import Nhân Viên Hệ Thống" 
        description="Đăng ký hàng loạt nhân sự vào hệ thống SAMS qua file CSV. Vui lòng đảm bảo định dạng file chính xác."
        portalName="HR PORTAL"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-0 border-none shadow-sm overflow-hidden bg-white">
            <div className="p-8 border-b border-[#F0F0F0] bg-gray-50/50">
               <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-[#4680FF] rounded-none flex items-center justify-center shadow-lg shadow-[#4680FF]/20">
                     <Upload size={20} className="text-white" />
                  </div>
                  <div>
                     <h3 className="text-sm font-bold text-[#262626] uppercase tracking-wider">Tải lên dữ liệu CSV</h3>
                     <p className="text-[11px] text-[#8C8C8C]">Kéo và thả file .csv của bạn vào vùng bên dưới</p>
                  </div>
               </div>
            </div>

            <div className="p-10">
              {!result ? (
                <div className="space-y-6">
                  <div 
                    {...getRootProps()} 
                    className={`border-2 border-dashed rounded-none p-16 flex flex-col items-center justify-center transition-all cursor-pointer ${isDragActive ? 'border-[#4680FF] bg-blue-50/30' : 'border-[#E8E8E8] hover:border-[#4680FF]/50 hover:bg-gray-50'}`}
                  >
                    <input {...getInputProps()} />
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                      <FileText size={32} className="text-[#8C8C8C]" />
                    </div>
                    {file ? (
                      <div className="text-center">
                        <p className="text-sm font-bold text-[#262626]">{file.name}</p>
                        <p className="text-[10px] text-[#8C8C8C] mt-1">{(file.size / 1024).toFixed(2)} KB</p>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setFile(null); }}
                          className="mt-4 text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline"
                        >
                          Thay đổi file
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <p className="text-sm font-bold text-[#262626]">Nhấp để tải lên hoặc kéo thả file</p>
                        <p className="text-[11px] text-[#8C8C8C] mt-2 italic">Hỗ trợ định dạng: .CSV chuẩn (UTF-8)</p>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 border-l-4 border-red-500 flex items-center space-x-3">
                      <AlertCircle size={18} className="text-red-500 flex-shrink-0" />
                      <p className="text-[11px] font-bold text-red-700">{error}</p>
                    </div>
                  )}

                  <button
                    onClick={handleUpload}
                    disabled={!file || loading}
                    className="w-full h-14 bg-[#4680FF] hover:bg-[#004AEB] text-white font-bold uppercase tracking-widest text-[11px] transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#4680FF]/20"
                  >
                    {loading ? (
                      <><Loader2 size={16} className="animate-spin mr-2" />Đang xử lý dữ liệu...</>
                    ) : (
                      <>Bắt đầu Import</>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Results Summary Grid */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-[#F0F4FF] border border-blue-100 text-center">
                      <p className="text-[10px] font-bold text-[#4680FF] uppercase tracking-widest mb-1">Tổng cộng</p>
                      <p className="text-2xl font-bold text-[#262626]">{result.total}</p>
                    </div>
                    <div className="p-4 bg-emerald-50 border border-emerald-100 text-center">
                      <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Thành công</p>
                      <p className="text-2xl font-bold text-[#262626]">{result.success}</p>
                    </div>
                    <div className="p-4 bg-red-50 border border-red-100 text-center">
                      <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-1">Thất bại</p>
                      <p className="text-2xl font-bold text-[#262626]">{result.failed}</p>
                    </div>
                  </div>

                  {result.failed > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 text-red-600">
                        <AlertCircle size={14} />
                        <h4 className="text-[11px] font-bold uppercase tracking-widest">Chi tiết lỗi dòng ({result.failed})</h4>
                      </div>
                      <div className="max-h-[200px] overflow-y-auto border border-red-100 rounded-none bg-red-50/20 p-4 custom-scrollbar">
                        {result.errors.map((err, idx) => (
                          <div key={idx} className="flex items-start space-x-3 py-2 border-b border-red-50/50 last:border-0">
                            <span className="text-[10px] font-bold text-red-500 mt-0.5">Dòng {err.row}:</span>
                            <span className="text-[11px] text-[#595959]">{err.reason}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.success > 0 && (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 flex items-center space-x-3">
                      <CheckCircle2 size={18} className="text-emerald-500" />
                      <p className="text-[11px] font-bold text-emerald-800">Cập nhật: {result.success} nhân sự đã được thêm vào cơ sở dữ liệu.</p>
                    </div>
                  )}

                  <div className="flex space-x-4">
                    <button 
                      onClick={() => setResult(null)}
                      className="flex-1 h-12 bg-white border border-[#E8E8E8] hover:border-[#4680FF] text-[#262626] font-bold uppercase tracking-widest text-[10px] transition-all"
                    >
                      Import file khác
                    </button>
                    <Link 
                      href="/hr/users"
                      className="flex-1 h-12 bg-[#262626] text-white font-bold uppercase tracking-widest text-[10px] flex items-center justify-center hover:bg-black transition-all"
                    >
                      Xem danh sách
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-8 border-none shadow-sm bg-white">
            <div className="flex items-center space-x-2 mb-4">
              <Info size={16} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold text-[#262626] uppercase tracking-widest">Hướng dẫn định dạng</h3>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#8C8C8C] uppercase">Cấu trúc Header (Bắt buộc):</p>
                <div className="bg-gray-50 p-2 font-mono text-[9px] text-[#595959] break-all leading-relaxed">
                  full_name, email, role_name, employee_code, department, phone
                </div>
              </div>
              <ul className="space-y-3 text-[11px] text-[#595959] list-disc pl-4 leading-relaxed">
                <li><strong className="text-[#262626]">role_name:</strong> Phải khớp chính xác (ADMIN, HR, STAFF, SECURITY).</li>
                <li><strong className="text-[#262626]">email:</strong> Duy nhất, định dạng hợp lệ.</li>
                <li><strong className="text-[#262626]">employee_code:</strong> Duy nhất (nếu có).</li>
                <li>Hệ thống tự động bỏ qua dòng lỗi và ghi nhận báo cáo.</li>
                <li>Mật khẩu mặc định sau khi import: <code className="bg-[#F0F4FF] text-[#4680FF] px-1 font-bold">Sams@2024</code></li>
              </ul>
              <button className="w-full mt-4 py-3 border border-[#4680FF] text-[#4680FF] text-[10px] font-bold uppercase tracking-widest hover:bg-blue-50 transition-all">
                Tải file mẫu (.csv)
              </button>
            </div>
          </Card>

          <Card className="p-8 border-none shadow-sm bg-[#262626] text-white">
             <div className="flex items-center space-x-3 mb-4">
                <Users size={20} className="text-[#4680FF]" />
                <h3 className="text-[11px] font-bold uppercase tracking-widest">Administrative Note</h3>
             </div>
             <p className="text-[11px] text-gray-400 leading-relaxed">
                Khi thực hiện bulk import, hệ thống sẽ tự động gán trạng thái <span className="text-emerald-400 font-bold">ACTIVE</span> cho tất cả nhân sự. 
                Vui lòng thông báo cho nhân viên thực hiện đổi mật khẩu ngay sau lần đăng nhập đầu tiên để đảm bảo an toàn.
             </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
