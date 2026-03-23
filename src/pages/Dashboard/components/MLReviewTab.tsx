// FILE: src/pages/Dashboard/components/MLReviewTab.tsx
import React, { useState } from 'react';
import { Typography, Table, Button, Tag, Card, Tooltip } from 'antd';
import { DatabaseOutlined, AuditOutlined } from '@ant-design/icons';
import { ThemeType } from '../../../theme/theme';
import { MLEvent } from '../../../types/database';
import { MLReviewActionModal } from '../modals/MLReviewActionModal'; // 👈 IMPORT MODAL VỪA TẠO
// import axiosClient from '../../../api/axiosClient';

const { Title, Text } = Typography;

interface MLReviewTabProps {
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark';
    mlEvents: MLEvent[];
    fetchMlEvents: () => void; // Truyền hàm gọi API từ Dashboard xuống để lấy data thực
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const MLReviewTab: React.FC<MLReviewTabProps> = ({
    themeStyles, themeMode, mlEvents, fetchMlEvents, showToast
}) => {

    const { COLORS, SPACING, SHADOWS } = themeStyles;

    // Quản lý Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<MLEvent | null>(null);
    const [isCreatingSnapshot, setIsCreatingSnapshot] = useState(false);

    // Usecase E5: Create Dataset Snapshot
    const handleCreateSnapshot = async () => {
        setIsCreatingSnapshot(true);
        try {
            // await axiosClient.post('/ml/dataset/snapshot');
            showToast('success', "Thành công", "Đã tạo bản SnapShot dữ liệu mới để huấn luyện AI.");
        } catch { // 👇 Sửa ở đây: Xóa (error: any) đi, chỉ để catch {
            showToast('error', "Thất bại", "Lỗi khi tạo Dataset Snapshot.");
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
            {/* Header & Usecase E5 (Create Snapshot) */}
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
                        onClick={handleCreateSnapshot}
                        style={{ background: COLORS.status.success, border: 'none', height: '40px', fontWeight: 600 }}
                    >
                        Tạo Dataset Snapshot
                    </Button>
                </Tooltip>
            </div>

            {/* Bảng danh sách sự kiện chờ duyệt */}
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

            {/* Ghép Component Modal vào đây */}
            <MLReviewActionModal
                isOpen={isModalOpen}
                eventData={selectedEvent}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => {
                    fetchMlEvents(); // Gọi lại API làm mới bảng
                }}
                themeStyles={themeStyles}
                showToast={showToast}
            />
        </div>
    );
};