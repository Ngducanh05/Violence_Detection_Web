import React, { useState } from 'react';
import { Typography, Button, Card, Table, Tag, Space, Divider, Modal } from 'antd';
import { DownloadOutlined, LikeOutlined, DislikeOutlined, CheckOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// Import Type từ Dashboard gốc
import { MLEvent } from '../Dashboard';
import { ThemeType } from '../../../theme/theme';

const { Title, Text } = Typography;

interface MLReviewTabProps {
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark';
    mlEvents: MLEvent[];
    setMlEvents: React.Dispatch<React.SetStateAction<MLEvent[]>>;
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const MLReviewTab: React.FC<MLReviewTabProps> = ({
    themeStyles, themeMode, mlEvents, setMlEvents, showToast
}) => {
    const { t } = useTranslation();
    const { COLORS, SPACING, SHADOWS } = themeStyles;

    // State quản lý việc mở Modal, dời từ Dashboard sang đây
    const [selectedMLEvent, setSelectedMLEvent] = useState<MLEvent | null>(null);

    // Xử lý tạo bản Snapshot
    const handleSnapshot = () => {
        showToast('success', t('msg_snapshot'), t('msg_snapshot_desc'));
    };

    // Xử lý hành động duyệt AI (Phê duyệt / Từ chối)
    const handleMLAction = (action: 'approve' | 'reject' | 'override') => {
        if (!selectedMLEvent) return;
        setMlEvents(prev => prev.filter(evt => evt.id !== selectedMLEvent.id));
        setSelectedMLEvent(null);
        let msg = "";
        if (action === 'approve') msg = t('msg_review_approve');
        if (action === 'reject') msg = t('msg_review_reject');
        if (action === 'override') msg = t('msg_review_override');
        showToast('success', t('msg_review_done'), msg);
    };

    // Định nghĩa Cột cho bảng (Dùng 'unknown' thay cho 'any')
    const mlColumns = [
        { title: t('col_event_id'), dataIndex: 'id', key: 'id', render: (text: string) => <Text strong style={{ color: COLORS.text.main }}>{text}</Text> },
        { title: t('col_video_name'), dataIndex: 'videoName', key: 'videoName', render: (text: string) => <Text style={{ color: COLORS.text.main }}>{text}</Text> },
        { title: t('col_ai_pred'), key: 'aiScore', render: (_: unknown, record: MLEvent) => (<Tag color={record.aiLabel === 'violence' ? 'error' : 'success'}>{record.aiLabel.toUpperCase()} ({record.aiScore}%)</Tag>) },
        {
            title: t('col_user_feedback'), dataIndex: 'userFeedback', key: 'userFeedback', render: (text: string) => {
                if (text === 'correct') return <Tag color="green"><LikeOutlined /> {t('tag_confirmed')}</Tag>;
                if (text === 'incorrect') return <Tag color="volcano"><DislikeOutlined /> {t('tag_disputed')}</Tag>;
                return <Tag color="default">{t('tag_none')}</Tag>;
            }
        },
        { title: t('col_action'), key: 'action', render: (_: unknown, record: MLEvent) => (<Button type="primary" size="small" onClick={() => setSelectedMLEvent(record)}>{t('btn_review')}</Button>) }
    ];

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <div>
                    <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>{t('ml_queue_title')}</Title>
                    <Text style={{ color: COLORS.text.muted }}>{t('ml_queue_desc')}</Text>
                </div>
                <Button type="primary" icon={<DownloadOutlined />} style={{ background: '#10b981', border: 'none' }} onClick={handleSnapshot}>
                    {t('btn_create_snapshot')}
                </Button>
            </div>

            <Card variant="borderless" style={{ borderRadius: '16px', boxShadow: SHADOWS.card, background: COLORS.surface, overflow: 'hidden' }}>
                <Table dataSource={mlEvents} columns={mlColumns} pagination={false} rowKey="id" locale={{ emptyText: t('empty_ml') }} />
            </Card>

            {/* MODAL ADMIN ML REVIEW CHUYỂN VÀO ĐÂY */}
            <Modal
                title={<span style={{ color: COLORS.text.main, fontSize: '18px' }}>{t('modal_ml_title')} {selectedMLEvent?.id}</span>}
                open={!!selectedMLEvent}
                onCancel={() => setSelectedMLEvent(null)}
                width={800} footer={null} centered destroyOnClose
                styles={{ header: { backgroundColor: 'transparent', borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '16px' } }}
            >
                {selectedMLEvent && (
                    <div style={{ marginTop: '20px' }}>
                        <div style={{ width: '100%', aspectRatio: '16/9', backgroundColor: '#000', borderRadius: '12px', overflow: 'hidden', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                            <span>[Video Player: {selectedMLEvent.videoName}]</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                            <Card size="small" style={{ background: themeMode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f8fafc', borderColor: COLORS.border }}>
                                <Text strong style={{ display: 'block', marginBottom: '8px', color: COLORS.text.main }}>{t('ai_pred_data')}</Text>
                                <p style={{ margin: 0, color: COLORS.text.muted }}>{t('label')} <Tag color={selectedMLEvent.aiLabel === 'violence' ? 'error' : 'success'}>{selectedMLEvent.aiLabel.toUpperCase()}</Tag></p>
                                <p style={{ margin: '8px 0 0 0', color: COLORS.text.muted }}>{t('confidence')} <b>{selectedMLEvent.aiScore}%</b></p>
                            </Card>
                            <Card size="small" style={{ background: themeMode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f8fafc', borderColor: COLORS.border }}>
                                <Text strong style={{ display: 'block', marginBottom: '8px', color: COLORS.text.main }}>{t('user_dispute')}</Text>
                                <p style={{ margin: 0, color: COLORS.text.muted }}>{t('status')} {selectedMLEvent.userFeedback === 'incorrect' ? <Tag color="volcano">{t('tag_disputed')}</Tag> : (selectedMLEvent.userFeedback === 'correct' ? <Tag color="green">{t('tag_confirmed')}</Tag> : <Tag>{t('tag_none')}</Tag>)}</p>
                                <p style={{ margin: '8px 0 0 0', color: COLORS.text.muted }}>{t('reported_at')} {selectedMLEvent.timestamp}</p>
                            </Card>
                        </div>

                        <Divider style={{ borderColor: COLORS.border }} />

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Space>
                                <Button type="primary" icon={<CheckOutlined />} style={{ background: '#10b981', border: 'none' }} onClick={() => handleMLAction('approve')}>{t('btn_approve_ai')}</Button>
                                <Button type="primary" danger icon={<CloseOutlined />} onClick={() => handleMLAction('reject')}>{t('btn_reject_ai')}</Button>
                            </Space>
                            <Button type="dashed" icon={<EditOutlined />} onClick={() => handleMLAction('override')}>{t('btn_override')}</Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};