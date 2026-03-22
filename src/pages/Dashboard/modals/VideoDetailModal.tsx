// FILE: src/pages/Dashboard/modals/VideoDetailModal.tsx
import React, { useState } from 'react';
import { Modal, Typography, Tag, Divider, Space, Button, message } from 'antd';
import { LikeOutlined, DislikeOutlined, FilePdfOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// Import Types từ Database (Sửa lại đường dẫn nếu cần)
import { AnalyzedVideo } from '../../../types/database';
import { ThemeType } from '../../../theme/theme';
import { TimelineBar } from '../Dashboard';
// import axiosClient from '../../../api/axiosClient';

const { Title, Text } = Typography;

interface VideoDetailModalProps {
    selectedVideo: AnalyzedVideo | null;
    setSelectedVideo: (video: AnalyzedVideo | null) => void;
    role: 'admin' | 'user';
    themeStyles: ThemeType;
    handleFeedback: (isCorrect: boolean) => void;
}

export const VideoDetailModal: React.FC<VideoDetailModalProps> = ({
    selectedVideo, setSelectedVideo, role, themeStyles, handleFeedback
}) => {
    const { t } = useTranslation();
    const { COLORS } = themeStyles;

    // STATE: Quản lý hiệu ứng loading khi đang tạo PDF
    const [isExporting, setIsExporting] = useState(false);

    if (!selectedVideo) return null;

    // HÀM XỬ LÝ: Gọi API xuất báo cáo PDF
    // HÀM XỬ LÝ: Gọi API xuất báo cáo PDF
    const handleExportReport = async () => {
        setIsExporting(true);
        try {
            // Giả lập thời gian server tạo PDF mất 1.5 giây
            await new Promise(resolve => setTimeout(resolve, 1500));

            message.success({
                content: `Đã tạo và tải xuống báo cáo PDF cho video: ${selectedVideo?.fileName}`,
                key: 'export_pdf',
                style: { marginTop: '10vh' }
            });
        } catch {
            // 👇 SỬA Ở ĐÂY: Xóa chữ (error) đi là xong
            message.error('Có lỗi xảy ra khi tạo báo cáo!');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Modal
            title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingRight: '32px' }}>
                    <span style={{ color: COLORS.text.main, fontSize: '18px' }}>
                        {t('modal_analysis_title') || 'Chi tiết phân tích:'} {selectedVideo.fileName}
                    </span>

                    {/* THÊM MỚI: NÚT XUẤT BÁO CÁO NGAY TRÊN HEADER MÀN HÌNH */}
                    <Button
                        type="primary"
                        icon={<FilePdfOutlined />}
                        loading={isExporting}
                        onClick={handleExportReport}
                        style={{ background: '#ef4444', border: 'none', borderRadius: '8px', fontWeight: 600, boxShadow: '0 4px 14px 0 rgba(239, 68, 68, 0.39)' }}
                    >
                        Xuất báo cáo PDF
                    </Button>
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
            <div style={{ width: '100%', height: '400px', backgroundColor: '#000', overflow: 'hidden', position: 'relative' }}>
                <video src={selectedVideo.videoUrl} controls autoPlay muted style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>

            <div style={{ padding: '24px' }}>
                {/* THÔNG TIN KẾT QUẢ AI */}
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

                {/* KHU VỰC PHẢN HỒI (CHỈ HIỆN VỚI NGƯỜI DÙNG BÌNH THƯỜNG KHI CÓ BẠO LỰC) */}
                {selectedVideo.status === 'violence' && role === 'user' && (
                    <div style={{ marginTop: '24px' }}>
                        <Divider style={{ borderColor: COLORS.border }} />
                        <div style={{ textAlign: 'center', padding: '10px 0' }}>
                            <Title level={5} style={{ color: COLORS.text.main, marginBottom: '16px' }}>
                                {t('feedback_ask') || 'Hệ thống nhận diện có chính xác không?'}
                            </Title>
                            <Space size="large">
                                <Button
                                    type="default" size="large" icon={<LikeOutlined />} onClick={() => handleFeedback(true)}
                                    style={{ color: '#10b981', borderColor: '#10b981', borderRadius: '8px', width: '140px' }}
                                >
                                    {t('btn_correct') || 'Chính xác'}
                                </Button>
                                <Button
                                    type="default" size="large" icon={<DislikeOutlined />} onClick={() => handleFeedback(false)}
                                    style={{ color: '#f87171', borderColor: '#f87171', borderRadius: '8px', width: '140px' }}
                                >
                                    {t('btn_incorrect') || 'Báo cáo sai'}
                                </Button>
                            </Space>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};