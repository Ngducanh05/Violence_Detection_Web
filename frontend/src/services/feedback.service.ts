import axiosClient from '../api/axiosClient';

export const feedbackApi = {
  async submit(sessionId: string, feedbackType: 'false_positive' | 'false_negative' | 'excellent', rating?: number, comment?: string) {
    const response = await axiosClient.post('/feedback', {
      session_id: sessionId,
      feedback_type: feedbackType,
      rating,
      comment,
    });
    return response.data;
  },
};
