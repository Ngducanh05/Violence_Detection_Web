import axios from 'axios';
import axiosClient, { tokenStorage } from '../api/axiosClient'; 
import type { AnalyzedVideo, Video } from '../types/database';

const AI_BASE_URL = "http://localhost:8001";
const BACKEND_URL = "http://localhost:8000";

// ==========================================
// 🛠️ UTILS
// ==========================================
const getFullUrl = (path: string) => {
  if (!path || path.trim() === '') return '';
  if (path.startsWith('http')) return path;
  return `${BACKEND_URL}/${path.replace(/^\/+/, '')}`;
};

// ==========================================
// 🎯 MAP DATA TỪ AI/DB → UI (PHIÊN BẢN BẤT TỬ)
// ==========================================

export const mapVideoToAnalyzedVideo = (video: any, session?: any): AnalyzedVideo => {
  const dataSrc = session || video;

  // 🔥 1. CHỮA LÀNH DỮ LIỆU CŨ: Tự bóc events ra tính điểm nếu Backend cũ trả về 0
  let maxEventScore = 0;
  if (dataSrc.events && dataSrc.events.length > 0) {
    maxEventScore = Math.max(
      ...dataSrc.events.map((ev: any) => {
        const evScore = ev.score || ev.confidence || 0;
        // Nếu có chữ violence mà điểm = 0 (do DB cũ), tự ép lên 1.0 (100%)
        return evScore > 0 ? evScore : (ev.event_type === 'violence' || ev.label === 'violence' ? 1.0 : 0);
      })
    );
  }

  // 🔥 2. LẤY ĐIỂM CAO NHẤT (Giữa max_prob của DB và maxEventScore tự tính)
  const rawScore = Math.max(
    dataSrc.max_prob || 0,
    dataSrc.violence_score || 0,
    video?.violence_score || 0,
    maxEventScore
  );
  
  const score = Math.round(rawScore * 100);

  const processedUrl = dataSrc.processed_video_path || video?.file_path || '';

  let finalStatus = dataSrc.status || video?.status || 'processing';
  if (['completed', 'done', 'success'].includes(finalStatus)) {
    finalStatus = score > 50 ? 'violence' : 'safe';
  }

  return {
    id: video.id || video.session_id,
    sessionId: session?.id || video.id,
    fileName: video.original_filename || video.title || `video-${(video.id || '').toString().slice(0, 8)}`,
    timestamp: video.created_at || new Date().toISOString(),
    thumb: '', 
    videoUrl: processedUrl,
    violenceScore: score,
    status: finalStatus, // Bây giờ nó sẽ là 'violence' cho cả video cũ!
    timeline: dataSrc.events ? dataSrc.events.map((ev: any) => {
      const evScore = ev.score || ev.confidence || 0;
      if (ev.event_type === 'violence' || ev.label === 'violence' || evScore >= 0.5) {
        return 'violence';
      }
      return 'safe';
    }) : [],
  };
};

export interface UploadResponse {
  status: string;
  session_id: string;
  video_url: string;
  max_prob: number;
  events: any[];
}

// ==========================================
// 🌐 API CALLS
// ==========================================
export const videoApi = {
  /**
   * 🚀 LUỒNG UPLOAD 3 BƯỚC: Web -> Init Session -> AI
   */
  async upload(file: File): Promise<UploadResponse> {
    try {
      // BƯỚC 1: Upload video lên Web Backend (Port 8000)
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      
      const videoRes = await axiosClient.post<Video>('/videos/upload', uploadFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const realVideoId = videoRes.data.id;

      // BƯỚC 2: Khởi tạo Session
      const startRes = await axiosClient.post('/analysis/start', {
        video_id: realVideoId,
        pipeline_spec: {} 
      });
      
      const sessionId = startRes.data.id || startRes.data.session_id;
      if (!sessionId) throw new Error("Không lấy được Session ID");

      // BƯỚC 3: Gửi file sang AI (Port 8001)
      const aiFormData = new FormData();
      aiFormData.append('file', file);
      aiFormData.append('session_id', String(sessionId)); 

      const token = tokenStorage.getAccess(); 

      const response = await axios.post<UploadResponse>(
        `${AI_BASE_URL}/api/analyze`,
        aiFormData,
        {
          headers: { 
            'Authorization': `Bearer ${token}`
          },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error("❌ LỖI UPLOAD:", error.response?.status, error.response?.data);
      throw error;
    }
  },

  // 📦 Lấy danh sách Video (GỌI ĐÚNG NHÀ /videos)
  async listMyVideos(): Promise<Video[]> {
    const response = await axiosClient.get<Video[]>('/videos');
    return response.data;
  },

  // 🔍 Lấy chi tiết Session phân tích
  async getVideo(sessionId: string): Promise<Video> {
    const response = await axiosClient.get<Video>(`/analysis/${sessionId}`);
    return response.data;
  },
  
  // 🗑️ Xóa Video (GỌI ĐÚNG NHÀ /videos)
  async deleteVideo(videoId: string) {
    const response = await axiosClient.delete(`/videos/${videoId}`); 
    return response.data;
  },
};