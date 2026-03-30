import React, { useState, useEffect, useRef } from 'react';
import { Typography, Row, Col, Card, Upload, Progress, Space, Button, Tag } from 'antd';
import type { UploadProps } from 'antd';
import { FileAddOutlined, LoadingOutlined, CloseCircleOutlined, DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import type { MessageInstance } from 'antd/es/message/interface';
import type { RcFile } from 'antd/es/upload/interface';

import { videoApi } from "../../../services/video.service"; 
import { ActivityChart, ActivityData } from '../../../components/charts/ActivityChart';
import { ViolencePieChart, PieChartData } from '../../../components/charts/ViolencePieChart';
import { ThemeType } from '../../../theme/theme';
import { ProcessingVideo } from '../../../types/database';
import { useAppStore } from '../../../store/store';

const { Title, Text } = Typography;
const { Dragger } = Upload;

// --- ProcessingCard Component ---
const ProcessingCard: React.FC<{
  video: ProcessingVideo;
  themeStyles: ThemeType;
  themeMode: 'light' | 'dark';
  onCancel?: (id: string) => void;
}> = ({ video, themeStyles, themeMode, onCancel }) => {
  const { COLORS, SHADOWS, SPACING } = themeStyles;

  const statusConfig = {
    uploading: { color: 'blue', text: 'Đang tải...', icon: <LoadingOutlined /> },
    queued: { color: 'warning', text: 'Đã tải, chờ AI...', icon: <FileAddOutlined /> },
    processing: {
      color: 'processing',
      text: 'AI đang chạy...',
      icon: <LoadingOutlined style={{ color: COLORS.primary }} />,
    },
    completed: {
      color: 'success',
      text: 'Hoàn tất!',
      icon: <CheckCircleOutlined style={{ color: '#10b981' }} />,
    },
    failed: {
      color: 'error',
      text: 'Lỗi',
      icon: <CloseCircleOutlined style={{ color: COLORS.status.danger }} />,
    },
  } as const;

  const currentStatus = statusConfig[video.status];

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }}>
      <Card
        style={{
          borderRadius: '16px',
          background: COLORS.surface,
          border: `1px solid ${COLORS.border}`,
          boxShadow: SHADOWS.card,
          marginBottom: SPACING.md,
        }}
        styles={{ body: { padding: '20px' } }}
      >
        <Row gutter={16} align="middle">
          <Col span={10}>
            <Space direction="vertical" size={2}>
              <Text strong style={{ color: COLORS.text.main }}>{video.fileName}</Text>
              <Text type="secondary" style={{ fontSize: '12px' }}>Size: {video.size || 'Unknown'}</Text>
            </Space>
          </Col>
          <Col span={8}>
            <Tag color={currentStatus.color} icon={currentStatus.icon}>{currentStatus.text}</Tag>
            <Progress percent={video.progress} size="small" showInfo={false} />
          </Col>
          <Col span={6} style={{ textAlign: 'right' }}>
            {onCancel && <Button type="dashed" danger icon={<DeleteOutlined />} onClick={() => onCancel(video.id)}>Hủy</Button>}
          </Col>
        </Row>
      </Card>
    </motion.div>
  );
};

// --- Main WorkspaceTab Component ---
interface WorkspaceTabProps {
  themeStyles: ThemeType;
  showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
  messageApi: MessageInstance;
  activityData: ActivityData[];
  pieData: PieChartData[];
  onUploadSuccess: () => void; // 🔥 Đã đổi sang onUploadSuccess
}

export const WorkspaceTab: React.FC<WorkspaceTabProps> = ({
  themeStyles, showToast, messageApi, activityData, pieData, onUploadSuccess,
}) => {
  const { t } = useTranslation();
  const { themeMode } = useAppStore();
  const { COLORS, SPACING, SHADOWS } = themeStyles;
  const [processingVideos, setProcessingVideos] = useState<ProcessingVideo[]>([]);

  // 🛡️ CHIÊU MỚI: Thùng rác nhốt bọn điệp viên Polling
  const intervalsRef = useRef<NodeJS.Timeout[]>([]);

  // 🛡️ CHIÊU MỚI: Khi chuyển qua Tab khác (Component bị unmount), giết sạch bọn Polling đang chạy ngầm
  useEffect(() => {
    return () => {
      intervalsRef.current.forEach(clearInterval);
    };
  }, []);

  const customRequest: UploadProps['customRequest'] = (options) => {
    const { file, onSuccess, onError } = options;
    const rcFile = file as RcFile;
    const tempId = Date.now().toString();

    // 1. Thêm thẻ video tạm vào UI báo đang Upload
    const newVideo: ProcessingVideo = {
      id: tempId,
      fileName: rcFile.name,
      size: `${(rcFile.size / 1024 / 1024).toFixed(1)} MB`,
      status: 'uploading',
      progress: 20,
    };
    setProcessingVideos((prev) => [newVideo, ...prev]);

    void (async () => {
      try {
        messageApi.open({ key: 'up', type: 'loading', content: 'Đang tải video lên server...' });

        // 2. GỌI API 3 BƯỚC CHUẨN (Đã gom hết trong videoApi.ts)
        const uploadResult = await videoApi.upload(rcFile);
        const realSessionId = uploadResult.session_id;

        // Cập nhật thẻ UI thành trạng thái "Đang xử lý" kèm ID thật
        setProcessingVideos((prev) =>
          prev.map((v) => (v.id === tempId ? { ...v, id: realSessionId, status: 'processing', progress: 50 } : v))
        );

        onSuccess?.('OK');
        showToast('success', 'Thành công', `Video ${rcFile.name} đang được AI xử lý ngầm.`);

        // 3. VÒNG LẶP POLLING ĐIỂM DANH AI (Mỗi 3s)
        const pollingInterval = setInterval(async () => {
          try {
            const sessionDetail = await videoApi.getVideo(realSessionId);
            
            if (sessionDetail.status === 'completed') {
              clearInterval(pollingInterval); // AI xong -> Dừng vòng lặp
              
              setProcessingVideos((prev) =>
                prev.map((v) => (v.id === realSessionId ? { ...v, status: 'completed', progress: 100 } : v))
              );
              showToast('success', 'Hoàn tất!', 'AI đã phân tích xong video.');
              
              // 🚀 Bấm chuông gọi Dashboard cập nhật lại Kho Video (để cái video mới hiện ra)
              onUploadSuccess();
              
              // Dọn dẹp thẻ hiển thị sau 3 giây
              setTimeout(() => {
                setProcessingVideos((prev) => prev.filter((v) => v.id !== realSessionId));
              }, 3000);
              
            } else if (sessionDetail.status === 'failed') {
              clearInterval(pollingInterval); // Lỗi -> Dừng
              setProcessingVideos((prev) =>
                prev.map((v) => (v.id === realSessionId ? { ...v, status: 'failed', progress: 0 } : v))
              );
              showToast('error', 'Lỗi phân tích', 'AI gặp sự cố khi xử lý video này.');
              
            } else {
              // Vẫn đang chạy thì mớm progress bar lên từ từ cho User đỡ chán
              setProcessingVideos((prev) =>
                prev.map((v) => {
                  if (v.id === realSessionId && v.progress < 95) return { ...v, progress: v.progress + 5 };
                  return v;
                })
              );
            }
          } catch (pollingErr) {
            console.error("Lỗi khi polling:", pollingErr);
          }
        }, 3000);

        // 🛡️ CHIÊU MỚI: Nhốt thằng điệp viên vừa tạo vào thùng rác để tí dễ dọn
        intervalsRef.current.push(pollingInterval);

      } catch (error: any) {
        console.error("Lỗi Upload:", error);
        const errorMsg = error.response?.data?.message || error.message || "Lỗi hệ thống";
        
        onError?.(error);
        setProcessingVideos((prev) =>
          prev.map((v) => (v.id === tempId ? { ...v, status: 'failed', error: errorMsg } : v))
        );
        showToast('error', 'Lỗi upload', errorMsg);
      }
    })();
  };

  const handleCancelProcessing = (id: string) => {
    setProcessingVideos((prev) => prev.filter((v) => v.id !== id));
  };

  return (
    <div>
      <div style={{ marginBottom: SPACING.xl }}>
        <Title level={2} style={{ color: COLORS.text.main, fontWeight: 700 }}>{t('workspace_title')}</Title>
        <Text style={{ color: COLORS.text.muted }}>{t('workspace_desc')}</Text>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: SPACING.xxl }}>
        <Col xs={24} lg={16}>
          <Card title={t('chart_trend')} variant="borderless" style={{ borderRadius: '20px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
            <div style={{ height: '300px' }}><ActivityChart data={activityData} /></div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title={t('chart_ratio')} variant="borderless" style={{ borderRadius: '20px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
            <div style={{ height: '300px' }}><ViolencePieChart data={pieData} /></div>
          </Card>
        </Col>
      </Row>

      <Title level={4} style={{ color: COLORS.text.main, marginBottom: SPACING.lg }}>Tải Video Lên Hệ Thống</Title>
      <Dragger multiple={false} accept="video/*" customRequest={customRequest} showUploadList={false} style={{ borderRadius: '24px', border: `3px dashed ${COLORS.border}` }}>
        <div style={{ padding: '40px' }}>
          <FileAddOutlined style={{ color: COLORS.primary, fontSize: '56px' }} />
          <div style={{ marginTop: '20px' }}>
            <Button type="primary" style={{ background: COLORS.primaryGradient, border: 'none', borderRadius: '12px', height: '50px' }}>{t('upload_title')}</Button>
          </div>
        </div>
      </Dragger>

      {processingVideos.length > 0 && (
        <div style={{ marginTop: SPACING.xxl }}>
          <Title level={4}>Video Đang Xử Lý ({processingVideos.length})</Title>
          <AnimatePresence>
            {processingVideos.map((video) => (
              <ProcessingCard key={video.id} video={video} themeStyles={themeStyles} themeMode={themeMode} onCancel={handleCancelProcessing} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};