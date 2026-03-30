import axiosClient from '../api/axiosClient';

export interface ProfileResponse {
  id: string;
  username: string;
  email: string;
  phone: string;
  role: 'user' | 'admin' | 'super_admin';
  status: 'active' | 'blocked' | 'suspended';
  created_at: string;
}

export const profileApi = {
  async me(): Promise<ProfileResponse> {
    const response = await axiosClient.get<ProfileResponse>('/profile/me');
    return response.data;
  },

  async updateProfile(payload: { username?: string; phone?: string }) {
    const response = await axiosClient.put<ProfileResponse>('/profile/me', payload);
    return response.data;
  },

  async changePassword(payload: { old_password: string; new_password: string }) {
    const response = await axiosClient.put('/profile/me/password', payload);
    return response.data;
  },
};
