import axiosClient from '../api/axiosClient';
import type { SystemUser } from '../types/database';

export interface DashboardStatsResponse {
  system_stats: {
    total_users: number;
    total_analysis_sessions: number;
  };
  pending_tasks: {
    open_reports: number;
    pending_ml_reviews: number;
  };
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
  status: 'active' | 'blocked' | 'suspended';
  created_at: string;
  last_login_at?: string | null;
}

export const mapUserToSystemUser = (user: UserResponse): SystemUser => ({
  id: user.id,
  name: user.username,
  email: user.email,
  role: user.role === 'user' ? 'user' : 'admin',
  status: user.status === 'active' ? 'active' : 'blocked',
  lastLogin: user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'N/A',
});

export const adminApi = {
  async stats(): Promise<DashboardStatsResponse> {
    const response = await axiosClient.get<DashboardStatsResponse>('/admin/dashboard/stats');
    return response.data;
  },

  async users(search?: string, statusFilter?: string): Promise<UserResponse[]> {
    const response = await axiosClient.get<UserResponse[]>('/admin/users', {
      params: {
        ...(search ? { search } : {}),
        ...(statusFilter ? { status_filter: statusFilter } : {}),
      },
    });
    return response.data;
  },

  async updateUserStatus(userId: string, nextStatus: 'active' | 'blocked') {
    const response = await axiosClient.patch(`/admin/users/${userId}/status`, null, {
      params: { new_status: nextStatus },
    });
    return response.data;
  },

  async updateUserRole(userId: string, role: 'admin' | 'user') {
    const response = await axiosClient.patch(`/admin/users/${userId}/role`, { role });
    return response.data;
  },

  async userLogs(userId: string) {
    const response = await axiosClient.get(`/admin/users/${userId}/logs`);
    return response.data;
  },
};
