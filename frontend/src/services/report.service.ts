import axiosClient from '../api/axiosClient';
import type { ReportItem, SystemUser } from '../types/database';

export interface ReportMessage {
  id: string;
  report_id: string;
  sender_user_id: string;
  message: string;
  attachments?: unknown;
  created_at: string;
}

export interface ReportDetail {
  id: string;
  reporter_user_id: string;
  message_type: string;
  target_type: string;
  category: string;
  title?: string | null;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority?: string | null;
  created_at: string;
  updated_at: string;
  messages: ReportMessage[];
}

const formatDate = (isoDate: string) => {
  const date = new Date(isoDate);
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

export const mapReportToItem = (report: ReportDetail | Omit<ReportDetail, 'messages'>): ReportItem => ({
  id: report.id,
  title: report.title || `${report.category} report`,
  date: formatDate(report.created_at),
  type: 'Ticket',
  result: report.status === 'resolved' ? 'SAFE' : report.status === 'closed' ? 'SAFE' : 'OPEN',
  status: report.status,
  category: report.category,
  description: report.description,
});

export const reportApi = {
  async listMine() {
    const response = await axiosClient.get<Omit<ReportDetail, 'messages'>[]>('/reports');
    return response.data;
  },

  async listAdmin() {
    const response = await axiosClient.get<Omit<ReportDetail, 'messages'>[]>('/admin/reports');
    return response.data;
  },

  async detail(reportId: string, isAdmin: boolean) {
    const prefix = isAdmin ? '/admin/reports' : '/reports';
    const response = await axiosClient.get<ReportDetail>(`${prefix}/${reportId}`);
    return response.data;
  },

  async create(payload: {
    message_type: string;
    target_type: string;
    category: string;
    description: string;
    title?: string;
    target_id?: string;
  }) {
    const response = await axiosClient.post('/reports', payload);
    return response.data;
  },

  async delete(reportId: string) {
    await axiosClient.delete(`/reports/${reportId}`);
  },

  async reply(reportId: string, message: string, isAdmin: boolean) {
    const prefix = isAdmin ? '/admin/reports' : '/reports';
    const response = await axiosClient.post(`${prefix}/${reportId}/messages`, { message });
    return response.data;
  },

  async updateStatus(reportId: string, status: 'open' | 'in_progress' | 'resolved' | 'closed', action_note?: string) {
    const response = await axiosClient.patch(`/admin/reports/${reportId}/status`, { status, action_note });
    return response.data;
  },

  async assign(reportId: string, assigned_admin_id: string) {
    const response = await axiosClient.patch(`/admin/reports/${reportId}/assign`, { assigned_admin_id });
    return response.data;
  },
};
