import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

/**
 * tokenStorage: Đã sửa Key từ access_token -> accessToken và refresh_token -> refreshToken
 * cho khớp với LocalStorage của bạn.
 */
export const tokenStorage = {
  getAccess: () => localStorage.getItem("accessToken"),
  getRefresh: () => localStorage.getItem("refreshToken"),

  set: (access: string, refresh: string) => {
    localStorage.setItem("accessToken", access);
    localStorage.setItem("refreshToken", refresh);
  },

  setAccess: (access: string) => {
    localStorage.setItem("accessToken", access);
  },

  clear: () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  },
};

/**
 * Khởi tạo Axios Client
 */
const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * REQUEST INTERCEPTOR: Tự động gắn Token vào mỗi yêu cầu
 */
axiosClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccess();
    if (token) {
      // Gán token vào Header Authorization
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Xử lý hàng chờ Request khi đang Refresh Token
 */
let isRefreshing = false;
let requestQueue: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  requestQueue.push(cb);
};

const onRefreshed = (token: string) => {
  requestQueue.forEach((cb) => cb(token));
  requestQueue = [];
};

/**
 * RESPONSE INTERCEPTOR: Xử lý lỗi 401 và Refresh Token
 */
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 1. Nếu không phải lỗi 401 hoặc request đã retry rồi thì thôi
    if (!error.response || error.response.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // 2. Chống lặp vô tận nếu chính API refresh cũng bị 401
    if (originalRequest.url.includes("/auth/refresh")) {
      isRefreshing = false;
      tokenStorage.clear();
      if (window.location.pathname !== "/auth") {
        window.location.href = "/auth?expired=true";
      }
      return Promise.reject(error);
    }

    // 3. Nếu đang có một request khác đang refresh, xếp hàng đợi
    if (isRefreshing) {
      return new Promise((resolve) => {
        subscribeTokenRefresh((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          // Dùng axiosClient để retry nhằm giữ các cấu hình mặc định
          resolve(axiosClient(originalRequest));
        });
      });
    }

    // 4. Bắt đầu quá trình Refresh Token
    originalRequest._retry = true; 
    isRefreshing = true;

    try {
      const refreshToken = tokenStorage.getRefresh();

      if (!refreshToken) {
        throw new Error("No refresh token");
      }

      // Gọi API refresh (Sử dụng axios gốc để tránh interceptor lặp)
      const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken, // Backend FastAPI cần field này
      });

      const newAccessToken = res.data.access_token;
      
      // Lưu token mới vào máy
      tokenStorage.setAccess(newAccessToken);
      
      // Giải phóng hàng đợi cho các request khác
      onRefreshed(newAccessToken);
      isRefreshing = false;

      // Cập nhật token mới cho request hiện tại và thử lại
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return axiosClient(originalRequest); 

    } catch (refreshError) {
      isRefreshing = false;
      tokenStorage.clear();
      
      // Nếu không refresh được thì buộc người dùng đăng nhập lại
      if (window.location.pathname !== "/auth") {
        window.location.href = "/auth";
      }
      return Promise.reject(refreshError);
    }
  }
);

export const buildMediaUrl = (rawPath?: string | null): string => {
  if (!rawPath) return "";
  if (/^https?:\/\//i.test(rawPath)) return rawPath;
  const normalized = rawPath.startsWith("/") ? rawPath : `/media/${rawPath}`;
  return `${API_ORIGIN}${normalized}`;
};

export default axiosClient;