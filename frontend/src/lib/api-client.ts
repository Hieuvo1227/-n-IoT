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

// Response interceptor - log lỗi ra console
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('[API Error Object]', error);
    console.error('[API Error Response]', error.response?.data);
    return Promise.reject(error);
  }
);

export default apiClient;
