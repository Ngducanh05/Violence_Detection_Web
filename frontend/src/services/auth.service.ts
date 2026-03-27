import axiosClient, { tokenStorage } from '../api/axiosClient';

export interface LoginResponse {
  access_token: string;
  refresh_token: string; // thêm
  token_type: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  username: string;
  phone: string;
  password: string;
}

export const authApi = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const response = await axiosClient.post<LoginResponse>('/auth/login', payload);

    // lưu cả access + refresh
    tokenStorage.set(response.data.access_token, response.data.refresh_token);

    return response.data;
  },

  async register(payload: RegisterPayload) {
    const response = await axiosClient.post('/auth/register', payload);
    return response.data;
  },

  async refresh() {
    const refreshToken = tokenStorage.getRefresh();

    if (!refreshToken) {
      throw new Error('No refresh token');
    }

    const response = await axiosClient.post('/auth/refresh', {
      refresh_token: refreshToken,
    });

    // cập nhật access token mới
    tokenStorage.setAccess(response.data.access_token);

    return response.data;
  },

  logout() {
    tokenStorage.clear();
  },
};