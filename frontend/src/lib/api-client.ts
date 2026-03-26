import axios from 'axios';
import Cookies from 'js-cookie';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor - thêm auth token từ cookie
apiClient.interceptors.request.use(
  (config) => {
    const token = Cookies.get('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - Xử lý Refresh Token tự động khi gặp 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Nếu lỗi 401 Unauthorized và request này chưa được retry
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Đảm bảo không gọi refresh token lại chính endpoint auth để tránh loop
      if (!originalRequest.url?.includes('/auth/login') && !originalRequest.url?.includes('/auth/refresh')) {
        originalRequest._retry = true;
        
        try {
          // Gọi API refresh token (kèm theo HTTP-Only cookie có sẵn nhờ withCredentials)
          const refreshResponse = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/refresh`,
            {},
            { withCredentials: true }
          );

          const { access_token } = refreshResponse.data;
          
          if (access_token) {
             // Cập nhật token mới vào storage
             Cookies.set('token', access_token, { expires: 1/24, path: '/' }); // 1 hr

             // Gắn token mới vào request bị lỗi và thử lại
             originalRequest.headers.Authorization = `Bearer ${access_token}`;
             return apiClient(originalRequest);
          }
        } catch (refreshError) {
          console.error('[Token Refresh] Phiên đăng nhập đã hết hạn hoàn toàn.', refreshError);
          // Refresh thất bại -> Xóa token và đá ra trang login
          Cookies.remove('token', { path: '/' });
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
      }
    }

    if (error.response) {
      console.error('[API Error Status]', error.response.status);
      console.error('[API Error Response]', error.response.data);
    } else if (error.request) {
      console.error('[Network Error] No response received from server.');
    } else {
      console.error('[API Setup Error]', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
