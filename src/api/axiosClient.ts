// src/api/axiosClient.ts
import axios from 'axios';

// Tạo một instance của axios với cấu hình mặc định
const axiosClient = axios.create({
    baseURL: 'http://localhost:8000/api/v1', // Đường dẫn tới Backend của bạn
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor: Tự động nhét Token vào mọi request gửi đi
axiosClient.interceptors.request.use(
    (config) => {
        // Lấy token từ LocalStorage (nơi chúng ta sẽ lưu khi đăng nhập thành công)
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default axiosClient;