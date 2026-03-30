export interface User {
  id: string;
  username: string;
  email: string;
  role: 'user' | 'admin' | 'reviewer' | 'super_admin';
  status: 'active' | 'blocked' | 'suspended';
  avatar_url?: string;
}

export interface Video {
  id: string;
  owner_user_id: string;
  original_filename: string;
  duration_sec: number | null;
  created_at: string;
  raw_path?: string;
  thumbnail_url?: string;
}

export interface AnalysisSession {
  id: string;
  video_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  pipeline_spec: Record<string, unknown>;
  started_at?: string;
  finished_at?: string;
  created_at: string;
}

export interface AnalysisEvent {
  id: string;
  session_id: string;
  event_type: string;
  score: number;
  t_start: number | null;
  t_end: number | null;
  payload: {
    bbox?: [number, number, number, number];
    pose?: unknown;
  };
  ml_review_status?: 'pending' | 'approved' | 'rejected' | 'overridden';
}

export interface AnalyzedVideo {
  id: string | number;
  fileName: string;
  timestamp: string;
  thumb: string;
  videoUrl: string;
  violenceScore: number;
  status: 'safe' | 'violence' | 'processing';
  timeline: ('safe' | 'violence')[];
  isDeleted?: boolean;
  ownerId?: string;
  sessionId?: string;
  durationSec?: number | null;
  rawPath?: string;
}

export interface ReportItem {
  id: string;
  title: string;
  date: string;
  type: 'PDF' | 'Excel' | 'Ticket';
  result: 'VIOLENCE FOUND' | 'SAFE' | 'OPEN';
  status?: 'open' | 'in_progress' | 'resolved' | 'closed';
  category?: string;
  description?: string;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  status: 'active' | 'blocked';
  lastLogin: string;
}

export interface MLEvent {
  id: string;
  videoId: string;
  videoName: string;
  timestamp: string;
  confidenceScore: number;
  originalLabel: 'safe' | 'violence';
  status: 'pending' | 'approved' | 'rejected' | 'overridden';
  overriddenLabel?: 'safe' | 'violence';
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}
export interface ProcessingVideo {
  id: string;
  fileName: string;
  size?: string;
  status: 'uploading' | 'queued' | 'processing' | 'failed' | 'completed'; // 🔥 Thêm 'completed'
  progress: number;
  error?: string;
  jobId?: string; // 🔥 Thêm jobId để điệp viên Polling biết đường mà đi hỏi thăm
}