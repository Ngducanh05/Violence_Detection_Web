// src/services/api.ts

// 1. Định nghĩa kiểu dữ liệu trả về từ Backend (Response)
export interface LoginResponse {
    token: string;
    accessToken: string; // Token để đăng nhập
    user?: {
        id: string;
        email: string;
        name: string;
        role: string;
    };
    // Thêm các trường khác nếu backend trả về thêm
}

// 2. Định nghĩa kiểu dữ liệu gửi lên (Payload)
export interface LoginPayload {
    email: string;
    password: string;
}

// Cấu hình đường dẫn Backend (Lưu ý port 3002 theo máy bạn)
const API_URL = 'http://localhost:3002/api/v1';

// 3. Object chứa các hàm gọi API
export const authApi = {
    /**
     * Hàm đăng nhập
     * @param email Email người dùng
     * @param password Mật khẩu
     * @returns Promise chứa dữ liệu LoginResponse
     */
    login: async (email: string, password: string): Promise<LoginResponse> => {
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            // Parse JSON từ response
            const data: unknown = await response.json();

            // Kiểm tra nếu response không OK (ví dụ 400, 401, 500)
            if (!response.ok) {
                // Ép kiểu lỗi để lấy message an toàn
                const errorData = data as { message?: string | string[] };
                const errorMessage = Array.isArray(errorData.message)
                    ? errorData.message.join(', ')
                    : errorData.message || 'Đăng nhập thất bại';
                throw new Error(errorMessage);
            }

            return data as LoginResponse;
        } catch (error: unknown) {
            if (error instanceof Error) throw error;
            throw new Error('Lỗi không xác định từ server');
        }
    }
};