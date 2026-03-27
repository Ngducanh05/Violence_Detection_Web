import axiosClient, { buildMediaUrl} from '../api/axiosClient';
import type { AnalysisSession, AnalyzedVideo, Video } from '../types/database';


const createTimeline = (segments = 12, violenceIndex: number[] = []): ('safe' | 'violence')[] => {
  const set = new Set(violenceIndex);
  return Array.from({ length: segments }, (_, index) => (set.has(index) ? 'violence' : 'safe'));
};

const computeViolenceMeta = (session?: AnalysisSession, eventScores: number[] = []) => {
  if (!session) {
    return {
      status: 'processing' as const,
      violenceScore: 0,
      timeline: createTimeline(),
    };
  }

  if (session.status === 'pending' || session.status === 'processing') {
    return {
      status: 'processing' as const,
      violenceScore: 0,
      timeline: createTimeline(),
    };
  }

  const maxScore = eventScores.length ? Math.round(Math.max(...eventScores) * 100) : 0;
  const status: 'violence' | 'safe' = maxScore > 0 ? 'violence' : 'safe';
  const violenceSegments = status === 'violence' ? [2, 3, 7] : [];
  return {
    status,
    violenceScore: maxScore,
    timeline: createTimeline(12, violenceSegments),
  };
};

export const mapVideoToAnalyzedVideo = (
  video: Video,
  session?: AnalysisSession,
  eventScores: number[] = []
): AnalyzedVideo => {
  const meta = computeViolenceMeta(session, eventScores);
  const videoUrl = buildMediaUrl(video.raw_path);

  return {
    id: video.id,
    fileName: video.original_filename || `video-${video.id}`,
    timestamp: video.created_at,
    thumb: '',
    videoUrl,
    violenceScore: meta.violenceScore,
    status: meta.status,
    timeline: meta.timeline,
    ownerId: video.owner_user_id,
    sessionId: session?.id,
    durationSec: video.duration_sec,
    rawPath: video.raw_path,
  };
};

export const videoApi = {
  async upload(file: File): Promise<Video> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosClient.post<Video>('/videos/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async listMyVideos(): Promise<Video[]> {
    const response = await axiosClient.get<Video[]>('/videos');
    return response.data;
  },

  async listAdminVideos(): Promise<Video[]> {
    const response = await axiosClient.get<Video[]>('/admin/analysis/videos');
    return response.data;
  },

  async getVideo(videoId: string): Promise<Video> {
    const response = await axiosClient.get<Video>(`/videos/${videoId}`);
    return response.data;
  },

  async deleteVideo(videoId: string) {
    await axiosClient.delete(`/videos/${videoId}`);
  },
};
