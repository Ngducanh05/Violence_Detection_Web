
export interface User {
    id: string;
    username: string;
    email: string;
    role: 'user' | 'admin' | 'reviewer';
    status: 'active' | 'suspended';
    avatar_url?: string;
}

export interface Video {
    id: string;
    owner_user_id: string;
    original_filename: string;
    duration_sec: number;
    created_at: string;
    thumbnail_url?: string;
}

export interface AnalysisSession {
    id: string;
    video_id: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pipeline_spec: Record<string, any>;
    started_at?: string;
    finished_at?: string;
}

export interface AnalysisEvent {
    id: string;
    session_id: string;
    event_type: string;
    score: number;
    t_start: number;
    t_end: number;
    payload: {
        bbox?: [number, number, number, number];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pose?: any;
    };
    ml_review_status?: 'pending' | 'approved' | 'rejected';
}

// ==========================================
// PHẦN 2: CÁC TYPE DÀNH CHO GIAO DIỆN FRONTEND
// (Chuyển từ file Dashboard.tsx sang đây)
// ==========================================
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
}

export interface ReportItem {
    id: string;
    title: string;
    date: string;
    type: 'PDF' | 'Excel';
    result: 'VIOLENCE FOUND' | 'SAFE';
}


export interface SystemUser {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'user';
    status: 'active' | 'blocked';
    lastLogin: string;
}

export interface ProcessingVideo {
    id: string; // ID tạm thời hoặc ID do Backend cấp
    fileName: string;
    size?: string; // Ví dụ: "15.5 MB"
    // Trạng thái: Đang tải lên, Đang chờ xếp hàng, AI đang phân tích, Thất bại
    status: 'uploading' | 'queued' | 'processing' | 'failed';
    progress: number; // Phần trăm từ 0-100
    error?: string; // Dòng thông báo lỗi nếu trạng thái là 'failed'
}

export interface MLEvent {
    id: string;
    videoId: string;
    videoName: string;
    timestamp: string; // Thời điểm xảy ra sự kiện trong video
    confidenceScore: number; // Độ tự tin của AI
    originalLabel: 'safe' | 'violence'; // Nhãn gốc do AI gắn
    status: 'pending' | 'approved' | 'rejected';
    overriddenLabel?: 'safe' | 'violence'; // Nhãn do Admin sửa lại 
    reviewNote?: string; // Ghi chú của Admin (E4)
    reviewedBy?: string; // ID của Admin đã duyệt
    reviewedAt?: string; // Thời gian duyệt
}