import React, { useState } from 'react';
import { Typography, Table, Button, Tag, Card, Tooltip } from 'antd';
import { DatabaseOutlined, AuditOutlined } from '@ant-design/icons';
import { ThemeType } from '../../../theme/theme';
import { MLEvent } from '../../../types/database';
import { MLReviewActionModal } from '../modals/MLReviewActionModal';

const { Title, Text } = Typography;

interface MLReviewTabProps {
  themeStyles: ThemeType;
  themeMode: 'light' | 'dark';
  mlEvents: MLEvent[];
  fetchMlEvents: () => void;
  handleCreateSnapshot: () => Promise<void>;
  handleReviewEvent: (eventId: string, payload: { decision: 'approved' | 'rejected' | 'overridden'; label_override?: string; note?: string }) => Promise<void>;
  showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const MLReviewTab: React.FC<MLReviewTabProps> = ({
  themeStyles,
  themeMode,
  mlEvents,
  fetchMlEvents,
  handleCreateSnapshot,
  handleReviewEvent,
  showToast,
}) => {
  const { COLORS, SPACING, SHADOWS } = themeStyles;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<MLEvent | null>(null);
  const [isCreatingSnapshot, setIsCreatingSnapshot] = useState(false);

  const onCreateSnapshot = async () => {
    setIsCreatingSnapshot(true);
    try {
      await handleCreateSnapshot();
      showToast('success', 'Thành công', 'Đã tạo bản snapshot dữ liệu mới.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lỗi khi tạo Dataset Snapshot.';
      showToast('error', 'Thất bại', message);
    } finally {
      setIsCreatingSnapshot(false);
    }
  };

  const handleOpenReview = (record: MLEvent) => {
    setSelectedEvent(record);
    setIsModalOpen(true);
  };

  const columns = [
    {
      title: 'Video / Sự kiện',
      dataIndex: 'videoName',
      key: 'videoName',
      render: (text: string) => <Text strong style={{ color: COLORS.text.main }}>{text}</Text>,
    },
    {
      title: 'Thời gian',
      dataIndex: 'timestamp',
      key: 'timestamp',
    },
    {
      title: 'Nhãn gốc (AI)',
      key: 'originalLabel',
      render: (_text: unknown, record: MLEvent) => (
        <Tag color={record.originalLabel === 'violence' ? 'error' : 'success'}>
          {record.originalLabel.toUpperCase()} ({record.confidenceScore}%)
        </Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'pending' ? 'warning' : status === 'approved' ? 'success' : 'default'}>
          {status.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_text: unknown, record: MLEvent) => (
        <Button
          type="primary"
          size="small"
          icon={<AuditOutlined />}
          onClick={() => handleOpenReview(record)}
          disabled={record.status !== 'pending'}
          style={{ background: record.status === 'pending' ? COLORS.primary : 'gray', border: 'none' }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.xl }}>
        <div>
          <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>ML Review Queue</Title>
          <Text style={{ color: COLORS.text.muted }}>Kiểm duyệt và tinh chỉnh kết quả phân tích của AI.</Text>
        </div>

        <Tooltip title="Đóng gói các kết quả đã duyệt thành Dataset mới để AI học lại">
          <Button
            type="primary"
            icon={<DatabaseOutlined />}
            loading={isCreatingSnapshot}
            onClick={onCreateSnapshot}
            style={{ background: COLORS.status.success, border: 'none', height: '40px', fontWeight: 600 }}
          >
            Tạo Dataset Snapshot
          </Button>
        </Tooltip>
      </div>

      <Card variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface, boxShadow: SHADOWS.card, overflow: 'hidden' }}>
        <Table
          dataSource={mlEvents}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          style={{ background: 'transparent' }}
          className={themeMode === 'dark' ? 'dark-table' : ''}
        />
      </Card>

      <MLReviewActionModal
        isOpen={isModalOpen}
        eventData={selectedEvent}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => fetchMlEvents()}
        onSubmitReview={(payload) => handleReviewEvent(selectedEvent!.id, payload)}
        themeStyles={themeStyles}
        showToast={showToast}
      />
    </div>
  );
};
