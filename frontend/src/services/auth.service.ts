import axiosClient, { tokenStorage } from '../api/axiosClient';

export interface LoginResponse {
  access_token: string;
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
    tokenStorage.set(response.data.access_token);
    return response.data;
  },

  async register(payload: RegisterPayload) {
    const response = await axiosClient.post('/auth/register', payload);
    return response.data;
  },

  logout() {
    tokenStorage.clear();
  },
};
