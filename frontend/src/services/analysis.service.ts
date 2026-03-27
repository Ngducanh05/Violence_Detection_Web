import axiosClient from '../api/axiosClient';
import type { AnalysisEvent, AnalysisSession, MLEvent } from '../types/database';

export interface AnalysisSessionDetail extends AnalysisSession {
  events: AnalysisEvent[];
}

export const mapPendingEvent = (event: AnalysisEvent): MLEvent => ({
  id: event.id,
  videoId: event.session_id,
  videoName: `Session ${event.session_id.slice(0, 8)}`,
  timestamp: `${event.t_start ?? 0}s - ${event.t_end ?? 0}s`,
  confidenceScore: Math.round((event.score || 0) * 100),
  originalLabel: event.event_type === 'violence' ? 'violence' : 'safe',
  status: (event.ml_review_status as MLEvent['status']) || 'pending',
});

export const analysisApi = {
  async start(videoId: string, pipeline_spec: Record<string, unknown> = { model_version: 'v1.0', threshold: 0.7 }) {
    const response = await axiosClient.post<AnalysisSession>('/analysis/start', { video_id: videoId, pipeline_spec });
    return response.data;
  },

  async listMine(): Promise<AnalysisSession[]> {
    const response = await axiosClient.get<AnalysisSession[]>('/analysis');
    return response.data;
  },

  async listAdmin(statusFilter?: string): Promise<AnalysisSession[]> {
    const response = await axiosClient.get<AnalysisSession[]>('/admin/analysis/sessions', {
      params: statusFilter ? { status_filter: statusFilter } : undefined,
    });
    return response.data;
  },

  async detail(sessionId: string): Promise<AnalysisSessionDetail> {
    const response = await axiosClient.get<AnalysisSessionDetail>(`/analysis/${sessionId}`);
    return response.data;
  },

  async delete(sessionId: string) {
    await axiosClient.delete(`/analysis/sessions/${sessionId}`);
  },

  async cancel(sessionId: string) {
    const response = await axiosClient.post(`/admin/analysis/sessions/${sessionId}/cancel`);
    return response.data;
  },

  async listPendingMlEvents(): Promise<AnalysisEvent[]> {
    const response = await axiosClient.get<AnalysisEvent[]>('/admin/ml-review/events/pending');
    return response.data;
  },

  async reviewEvent(eventId: string, payload: { decision: 'approved' | 'rejected' | 'overridden'; label_override?: string; note?: string }) {
    const response = await axiosClient.post(`/admin/ml-review/events/${eventId}/review`, payload);
    return response.data;
  },

  async createSnapshot() {
    const response = await axiosClient.post('/admin/ml-review/dataset/snapshot');
    return response.data;
  },
};
