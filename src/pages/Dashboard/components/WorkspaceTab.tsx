// FILE: src/pages/Dashboard/components/WorkspaceTab.tsx
import React, { useState } from 'react';
import { Typography, Row, Col, Card, Upload, Progress, Space, Button, Tag } from 'antd';
import { FileAddOutlined, LoadingOutlined, CloseCircleOutlined, DeleteOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import type { MessageInstance } from 'antd/es/message/interface';
import type { RcFile } from 'antd/es/upload';

import { ActivityChart, ActivityData } from '../../../components/charts/ActivityChart';
import { ViolencePieChart, PieChartData } from '../../../components/charts/ViolencePieChart';
import { ThemeType } from '../../../theme/theme';
import { ProcessingVideo } from '../../../types/database';
import { useAppStore } from '../../../store/store'; // 👇 LẤY THÊM STORE

const { Title, Text } = Typography;
const { Dragger } = Upload;

// ==========================================
// 🛠️ THÀNH PHẦN 1: CARD VIDEO ĐANG XỬ LÝ
// ==========================================
const ProcessingCard: React.FC<{
    video: ProcessingVideo;
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark'; // 👇 ĐÃ THÊM PROP NÀY
    onCancel?: (id: string) => void
}> = ({ video, themeStyles, themeMode, onCancel }) => {
    const { COLORS, SHADOWS, SPACING } = themeStyles;

    const statusConfig = {
        uploading: { color: 'blue', text: 'Đang tải...', icon: <LoadingOutlined /> },
        queued: { color: 'warning', text: 'Chờ AI...', icon: <FileAddOutlined /> },
        processing: { color: 'processing', text: 'AI đang chạy...', icon: <LoadingOutlined style={{ color: COLORS.primary }} /> },
        failed: { color: 'error', text: 'Lỗi', icon: <CloseCircleOutlined style={{ color: COLORS.status.danger }} /> }
    };

    const currentStatus = statusConfig[video.status];

    return (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.2 }}>
            <Card
                style={{ borderRadius: '16px', background: COLORS.surface, border: `1px solid ${COLORS.border}`, boxShadow: SHADOWS.card, marginBottom: SPACING.md, transition: 'all 0.3s ease' }}
                styles={{ body: { padding: '20px' } }}
            >
                <Row gutter={16} align="middle">
                    <Col span={10}>
                        <Space direction="vertical" size={2}>
                            <Text strong style={{ color: COLORS.text.main, fontSize: '15px' }}>{video.fileName}</Text>
                            <Text type="secondary" style={{ fontSize: '12px' }}>Size: {video.size || 'Unknown'}</Text>
                        </Space>
                    </Col>

                    <Col span={8}>
                        <Space direction="vertical" size={2} style={{ width: '100%' }}>
                            <Tag color={currentStatus.color} icon={currentStatus.icon} style={{ borderRadius: '6px', border: 'none', fontWeight: 600 }}>
                                {currentStatus.text}
                            </Tag>
                            <div style={{ marginTop: '4px' }}>
                                {video.status === 'failed' ? (
                                    <Text type="danger" style={{ fontSize: '11px' }}>Lỗi dữ liệu</Text>
                                ) : (
                                    <Progress percent={video.progress} strokeColor={video.status === 'queued' ? '#f59e0b' : COLORS.primaryGradient} size="small" showInfo={false} trailColor={themeMode === 'dark' ? '#334155' : '#e2e8f0'} />
                                )}
                            </div>
                        </Space>
                    </Col>

                    <Col span={6} style={{ textAlign: 'right' }}>
                        {(video.status === 'uploading' || video.status === 'queued') && onCancel && (
                            <Button
                                type="dashed" danger icon={<DeleteOutlined />} onClick={() => onCancel(video.id)}
                                style={{ borderRadius: '8px', border: `1px dashed ${COLORS.status.danger}`, color: COLORS.status.danger, fontWeight: 600 }}
                            >
                                Hủy xử lý
                            </Button>
                        )}
                    </Col>
                </Row>
            </Card>
        </motion.div>
    );
};

// ==========================================
// 🛠️ THÀNH PHẦN CHÍNH: WORKSPACE TAB
// ==========================================
interface WorkspaceTabProps {
    themeStyles: ThemeType;
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
    messageApi: MessageInstance; // 👇 PHẢI CÓ DÒNG NÀY ĐỂ HẾT LỖI TẠI DASHBOARD.TSX
    activityData: ActivityData[];
    pieData: PieChartData[];
}

export const WorkspaceTab: React.FC<WorkspaceTabProps> = ({
    themeStyles, showToast, messageApi, activityData, pieData
}) => {
    const { t } = useTranslation();
    const { themeMode } = useAppStore(); // 👇 LẤY THEMEMODE TRỰC TIẾP TỪ STORE
    const { COLORS, SPACING, SHADOWS } = themeStyles;

    const [processingVideos, setProcessingVideos] = useState<ProcessingVideo[]>([]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const customRequest = async ({ file, onSuccess, onError }: any) => {
        const rcFile = file as RcFile;
        const newVideoId = Date.now().toString();

        const newVideo: ProcessingVideo = { id: newVideoId, fileName: rcFile.name, size: `${(rcFile.size / 1024 / 1024).toFixed(1)} MB`, status: 'uploading', progress: 0 };
        setProcessingVideos(prev => [newVideo, ...prev]);

        try {
            messageApi.open({ key: 'up', type: 'loading', content: 'Đang khởi tạo luồng tải lên...' });
            setTimeout(() => {
                setProcessingVideos(prev => prev.map(v => v.id === newVideoId ? { ...v, status: 'queued', progress: 100 } : v));
                onSuccess("OK");
                showToast('success', "Tải lên thành công", `Video đã được đưa vào hàng chờ.`);

                setTimeout(() => {
                    setProcessingVideos(prev => prev.map(v => v.id === newVideoId ? { ...v, status: 'processing', progress: 50 } : v));
                    setTimeout(() => {
                        setProcessingVideos(prev => prev.filter(v => v.id !== newVideoId));
                        showToast('success', "Phân tích hoàn tất", `Video ${rcFile.name} đã sẵn sàng xem kết quả.`);
                    }, 3000);
                }, 2000);
            }, 2000);
        } catch (error) {
            onError(error);
            setProcessingVideos(prev => prev.map(v => v.id === newVideoId ? { ...v, status: 'failed', error: "Lỗi kết nối server" } : v));
            showToast('error', "Tải lên thất bại");
        }
    };

    const handleCancelProcessing = (id: string) => {
        setProcessingVideos(prev => prev.filter(v => v.id !== id));
        showToast('success', "Đã hủy xử lý video");
    };

    return (
        <div>
            <div style={{ marginBottom: SPACING.xl }}>
                <Title level={2} style={{ color: COLORS.text.main, margin: 0, fontWeight: 700 }}>{t('workspace_title')}</Title>
                <Text style={{ color: COLORS.text.muted }}>{t('workspace_desc')}</Text>
            </div>

            <Row gutter={[24, 24]} style={{ marginBottom: SPACING.xxl }}>
                <Col xs={24} lg={16}>
                    <Card title={<span style={{ color: COLORS.text.main, fontWeight: 600 }}>{t('chart_trend')}</span>} variant="borderless" style={{ borderRadius: '20px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
                        <div style={{ height: '300px', width: '100%' }}>
                            <ActivityChart data={activityData} />
                        </div>
                    </Card>
                </Col>
                <Col xs={24} lg={8}>
                    <Card title={<span style={{ color: COLORS.text.main, fontWeight: 600 }}>{t('chart_ratio')}</span>} variant="borderless" style={{ borderRadius: '20px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
                        <div style={{ height: '300px', width: '100%' }}>
                            <ViolencePieChart data={pieData} />
                        </div>
                    </Card>
                </Col>
            </Row>

            <Title level={4} style={{ color: COLORS.text.main, marginBottom: SPACING.lg, fontWeight: 600 }}>Tải Video Lên Hệ Thống</Title>

            <div style={{ padding: '0 8px' }}>
                <Dragger
                    style={{
                        background: themeMode === 'dark' ? 'rgba(30, 41, 59, 0.5)' : '#fff',
                        border: `3px dashed ${COLORS.border}`,
                        borderRadius: '24px',
                        transition: 'all 0.3s ease'
                    }}
                    height={280}
                    multiple={false}
                    accept="video/*"
                    customRequest={customRequest}
                    // 👇 THÊM DÒNG NÀY ĐỂ XÓA DÒNG TÊN FILE THỪA
                    showUploadList={false}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '0 30px' }}>
                        <p className="ant-upload-drag-icon"><FileAddOutlined style={{ color: COLORS.primary, fontSize: '56px', marginBottom: '20px' }} /></p>
                        <Button
                            type="primary" size="large" icon={<CloudUploadOutlined style={{ fontSize: '20px' }} />}
                            style={{ background: COLORS.primaryGradient, border: 'none', borderRadius: '12px', height: '55px', padding: '0 40px', fontSize: '16px', fontWeight: 600, boxShadow: '0 10px 20px -5px rgba(99, 102, 241, 0.5)', marginBottom: '16px' }}
                        >
                            {t('upload_title')}
                        </Button>
                        <Text style={{ color: COLORS.text.muted, fontSize: '14px' }}>{t('upload_desc')}</Text>
                    </div>
                </Dragger>
            </div>

            {processingVideos.length > 0 && (
                <div style={{ marginTop: SPACING.xxl, marginBottom: SPACING.xl }}>
                    <Title level={4} style={{ color: COLORS.text.main, marginBottom: SPACING.lg, fontWeight: 600 }}>Video Đang Được Phân Tích ({processingVideos.length})</Title>
                    <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '0 8px' }} className="custom-scroll">
                        <AnimatePresence>
                            {processingVideos.map(video => (
                                <ProcessingCard key={video.id} video={video} themeStyles={themeStyles} themeMode={themeMode} onCancel={handleCancelProcessing} />
                            ))}
                        </AnimatePresence>
                    </div>
                </div>
            )}
        </div>
    );
};