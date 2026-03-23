// FILE: src/pages/Dashboard/modals/MLReviewActionModal.tsx
import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, Typography, Space } from 'antd';
import { MLEvent } from '../../../types/database';
import { ThemeType } from '../../../theme/theme';
// import axiosClient from '../../../api/axiosClient';

const { Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface MLReviewActionModalProps {
    isOpen: boolean;
    eventData: MLEvent | null;
    onClose: () => void;
    onSuccess: () => void; // Gọi lại hàm fetch danh sách sau khi duyệt xong
    themeStyles: ThemeType;
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const MLReviewActionModal: React.FC<MLReviewActionModalProps> = ({
    isOpen, eventData, onClose, onSuccess, themeStyles, showToast
}) => {

    const { COLORS } = themeStyles;
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);

    // Reset form mỗi khi mở modal với event mới
    useEffect(() => {
        if (eventData && isOpen) {
            form.setFieldsValue({
                action: 'approve', // Mặc định là đồng ý với AI
                overriddenLabel: eventData.originalLabel,
                reviewNote: ''
            });
        }
    }, [eventData, isOpen, form]);

    interface ActionFormValues {
        action: string;
        overriddenLabel?: string;
        reviewNote?: string;
    }

    const handleActionSubmit = async (values: ActionFormValues) => {
        if (!eventData) return;
        setLoading(true);
        try {
            console.log("Dữ liệu gửi lên BE:", values);
            showToast('success', "Đã lưu kết quả duyệt", `Sự kiện từ video ${eventData.videoName} đã được xử lý.`);
            onSuccess();
            onClose();
        } catch {
            showToast('error', "Thất bại", "Lỗi khi lưu đánh giá");
        } finally {
            setLoading(false);
        }
    };

    if (!eventData) return null;

    return (
        <Modal
            title={<span style={{ color: COLORS.text.main }}>Đánh giá kết quả AI: {eventData.videoName}</span>}
            open={isOpen}
            onCancel={onClose}
            footer={null}
            destroyOnClose
            styles={{ header: { borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '16px' } }}
        >
            <div style={{ padding: '16px 0' }}>
                <Space direction="vertical" style={{ width: '100%', marginBottom: '24px' }}>
                    <Text type="secondary">Nhãn gốc do AI gắn: <strong style={{ color: eventData.originalLabel === 'violence' ? COLORS.status.danger : COLORS.status.success }}>{eventData.originalLabel.toUpperCase()}</strong> ({eventData.confidenceScore}%)</Text>
                    <Text type="secondary">Thời điểm: {eventData.timestamp}</Text>
                </Space>

                <Form form={form} layout="vertical" onFinish={handleActionSubmit}>
                    {/* Usecase E2: Approve / Reject */}
                    <Form.Item name="action" label="Quyết định của Admin" rules={[{ required: true }]}>
                        <Select size="large">
                            <Option value="approve">Đồng ý với AI (Approve)</Option>
                            <Option value="reject">Từ chối / Báo cáo sai (Reject)</Option>
                        </Select>
                    </Form.Item>

                    {/* Usecase E3: Override Label (Chỉ hiện khi Reject) */}
                    <Form.Item
                        noStyle
                        shouldUpdate={(prevValues, currentValues) => prevValues.action !== currentValues.action}
                    >
                        {({ getFieldValue }) =>
                            getFieldValue('action') === 'reject' ? (
                                <Form.Item name="overriddenLabel" label="Ghi đè nhãn mới (Override Label)" rules={[{ required: true }]}>
                                    <Select size="large">
                                        <Option value="safe">SAFE (An toàn)</Option>
                                        <Option value="violence">VIOLENCE (Bạo lực)</Option>
                                    </Select>
                                </Form.Item>
                            ) : null
                        }
                    </Form.Item>

                    {/* Usecase E4: Add Review Note */}
                    <Form.Item name="reviewNote" label="Ghi chú đánh giá (Review Note)">
                        <TextArea rows={4} placeholder="Nhập lý do duyệt hoặc mô tả sai lệch của AI..." style={{ borderRadius: '8px' }} />
                    </Form.Item>

                    <Form.Item style={{ textAlign: 'right', marginTop: '32px', marginBottom: 0 }}>
                        <Space>
                            <Button onClick={onClose} disabled={loading}>Hủy</Button>
                            <Button type="primary" htmlType="submit" loading={loading} style={{ background: COLORS.primaryGradient, border: 'none' }}>
                                Lưu đánh giá
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </div>
        </Modal>
    );
};