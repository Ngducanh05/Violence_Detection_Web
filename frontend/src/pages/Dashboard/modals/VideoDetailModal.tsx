// FILE: src/pages/Dashboard/modals/VideoDetailModal.tsx
import React, { useState } from 'react';
import { Modal, Typography, Tag, Divider, Space, Button, message, Tooltip } from 'antd';
import { LikeOutlined, DislikeOutlined, FilePdfOutlined, ReloadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// Import Types từ Database
import { AnalyzedVideo } from '../../../types/database';
import { ThemeType } from '../../../theme/theme';
import { TimelineBar } from '../Dashboard';

const { Title, Text } = Typography;

interface VideoDetailModalProps {
    selectedVideo: AnalyzedVideo | null;
    setSelectedVideo: (video: AnalyzedVideo | null) => void;
    role: 'admin' | 'user';
    themeStyles: ThemeType;
    handleFeedback: (isCorrect: boolean) => void;
    handleReAnalyze?: (videoId: string) => Promise<void>;
}

export const VideoDetailModal: React.FC<VideoDetailModalProps> = ({
    selectedVideo, setSelectedVideo, role, themeStyles, handleFeedback, handleReAnalyze
}) => {
    const { t } = useTranslation();
    const { COLORS } = themeStyles;

    // STATE: Quản lý hiệu ứng loading
    const [isExporting, setIsExporting] = useState(false);
    const [isReAnalyzing, setIsReAnalyzing] = useState(false);

    if (!selectedVideo) return null;

    // HÀM XỬ LÝ: Xuất PDF
    const handleExportReport = async () => {
        setIsExporting(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));
            message.success({
                content: `Đã tạo và tải xuống báo cáo PDF cho video: ${selectedVideo.fileName}`,
                key: 'export_pdf',
                style: { marginTop: '10vh' }
            });
        } catch {
            message.error('Có lỗi xảy ra khi tạo báo cáo!');
        } finally {
            setIsExporting(false);
        }
    };

    // HÀM XỬ LÝ (MỚI): Usecase D6 - Re-run Analysis (Chỉ Admin)
    const handleReRunAnalysis = async () => {
        setIsReAnalyzing(true);
        try {
            if (handleReAnalyze) {
                await handleReAnalyze(String(selectedVideo.id));
            } else {
                await new Promise(resolve => setTimeout(resolve, 1200));
            }
            message.success({
                content: `Đã đưa video ${selectedVideo.fileName} vào hàng đợi phân tích lại!`,
                key: 'rerun_analysis',
                style: { marginTop: '10vh' }
            });
            // Tùy logic BE, có thể đóng modal hoặc chuyển trạng thái thành 'queued'
            setSelectedVideo(null);
        } catch {
            message.error('Lỗi khi yêu cầu phân tích lại!');
        } finally {
            setIsReAnalyzing(false);
        }
    };

    return (
        <Modal
            title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingRight: '32px' }}>
                    <span style={{ color: COLORS.text.main, fontSize: '18px' }}>
                        {t('modal_analysis_title') || 'Chi tiết phân tích:'} {selectedVideo.fileName}
                    </span>

                    <Space>
                        {/* NÚT MỚI: D6 - RE-RUN ANALYSIS (CHỈ ADMIN) */}
                        {role === 'admin' && (
                            <Tooltip title="Yêu cầu hệ thống AI phân tích lại video này từ đầu">
                                <Button
                                    type="default"
                                    icon={<ReloadOutlined />}
                                    loading={isReAnalyzing}
                                    onClick={handleReRunAnalysis}
                                    style={{ borderRadius: '8px', fontWeight: 600, color: COLORS.primary, borderColor: COLORS.primary }}
                                >
                                    Phân tích lại
                                </Button>
                            </Tooltip>
                        )}

                        {/* NÚT CŨ: XUẤT PDF */}
                        <Button
                            type="primary"
                            icon={<FilePdfOutlined />}
                            loading={isExporting}
                            onClick={handleExportReport}
                            style={{ background: '#ef4444', border: 'none', borderRadius: '8px', fontWeight: 600, boxShadow: '0 4px 14px 0 rgba(239, 68, 68, 0.39)' }}
                        >
                            Xuất báo cáo PDF
                        </Button>
                    </Space>
                </div>
            }
            open={!!selectedVideo}
            onCancel={() => setSelectedVideo(null)}
            width={850}
            footer={null}
            centered
            destroyOnClose
            styles={{
                header: { backgroundColor: 'transparent', borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '16px' },
                body: { padding: '24px 0 0 0' }
            }}
        >
            {/* KHU VỰC PHÁT VIDEO */}
            <div style={{ width: '100%', height: '400px', backgroundColor: '#000', overflow: 'hidden', position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {selectedVideo.videoUrl ? (
                    <video src={selectedVideo.videoUrl} controls autoPlay muted style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                    <div style={{ textAlign: 'center' }}>
                        <Typography.Text style={{ color: '#94a3b8', fontSize: '16px' }}>
                            {selectedVideo.status === 'processing' 
                                ? 'AI đang phân tích, video sẽ hiển thị sau...' 
                                : 'Video không khả dụng hoặc chưa có đường dẫn.'}
                        </Typography.Text>
                    </div>
                )}
            </div>

            <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <Title level={4} style={{ color: COLORS.text.main, margin: 0 }}>Kết quả phân tích:</Title>
                    <Tag color={selectedVideo.status === 'violence' ? 'error' : 'success'} style={{ fontSize: '14px', padding: '6px 14px', fontWeight: 600, borderRadius: '6px', border: 'none' }}>
                        {selectedVideo.status === 'violence' ? `PHÁT HIỆN BẠO LỰC (${selectedVideo.violenceScore}%)` : 'AN TOÀN'}
                    </Tag>
                </div>

                <TimelineBar timeline={selectedVideo.timeline || []} colors={COLORS} height="12px" />
                <Text type="secondary" style={{ fontSize: '12px', display: 'block', marginTop: '8px' }}>
                    * Các đoạn màu đỏ thể hiện thời điểm AI phát hiện có dấu hiệu bạo lực trong luồng video.
                </Text>

                {selectedVideo.status === 'violence' && role === 'user' && (
                    <div style={{ marginTop: '24px' }}>
                        <Divider style={{ borderColor: COLORS.border }} />
                        <div style={{ textAlign: 'center', padding: '10px 0' }}>
                            <Title level={5} style={{ color: COLORS.text.main, marginBottom: '16px' }}>
                                {t('feedback_ask') || 'Hệ thống nhận diện có chính xác không?'}
                            </Title>
                            <Space size="large">
                                <Button
                                    type="default" onClick={() => handleFeedback(true)}
                                    style={{
                                        color: '#10b981', borderColor: '#10b981', borderRadius: '8px',
                                        padding: '0 24px', height: '44px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600
                                    }}
                                >
                                    <LikeOutlined /> {t('btn_correct') || 'Đúng (Có bạo lực)'}
                                </Button>
                                <Button
                                    type="default" onClick={() => handleFeedback(false)}
                                    style={{
                                        color: '#f87171', borderColor: '#f87171', borderRadius: '8px',
                                        padding: '0 24px', height: '44px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600
                                    }}
                                >
                                    <DislikeOutlined /> {t('btn_incorrect') || 'Sai (Báo động giả)'}
                                </Button>
                            </Space>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};