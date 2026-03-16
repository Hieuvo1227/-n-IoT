import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-100 text-red-600 mb-6 animate-pulse">
          <ShieldAlert size={40} />
        </div>
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">403 - Cấm Truy Cập</h1>
        <p className="text-lg text-gray-600 mb-10">
          Bạn không có đủ quyền hạn để xem trang này. Vui lòng liên hệ quản trị viên nếu bạn tin rằng đây là lỗi.
        </p>
        <Link 
          href="/"
          className="inline-flex items-center justify-center px-8 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-all transform active:scale-95"
        >
          Quay lại Trang chủ
        </Link>
      </div>
    </div>
  );
}
