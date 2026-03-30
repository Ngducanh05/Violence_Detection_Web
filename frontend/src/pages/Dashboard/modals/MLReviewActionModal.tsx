import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, Typography, Space } from 'antd';
import { MLEvent } from '../../../types/database';
import { ThemeType } from '../../../theme/theme';

const { Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface MLReviewActionModalProps {
  isOpen: boolean;
  eventData: MLEvent | null;
  onClose: () => void;
  onSuccess: () => void;
  onSubmitReview: (payload: { decision: 'approved' | 'rejected' | 'overridden'; label_override?: string; note?: string }) => Promise<void>;
  themeStyles: ThemeType;
  showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const MLReviewActionModal: React.FC<MLReviewActionModalProps> = ({
  isOpen,
  eventData,
  onClose,
  onSuccess,
  onSubmitReview,
  themeStyles,
  showToast,
}) => {
  const { COLORS } = themeStyles;
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (eventData && isOpen) {
      form.setFieldsValue({
        action: 'approve',
        overriddenLabel: eventData.originalLabel,
        reviewNote: '',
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
      const payload =
        values.action === 'approve'
          ? { decision: 'approved' as const, note: values.reviewNote }
          : values.overriddenLabel && values.overriddenLabel !== eventData.originalLabel
            ? { decision: 'overridden' as const, label_override: values.overriddenLabel, note: values.reviewNote }
            : { decision: 'rejected' as const, note: values.reviewNote };

      await onSubmitReview(payload);
      showToast('success', 'Đã lưu kết quả duyệt', `Sự kiện ${eventData.id.slice(0, 8)} đã được xử lý.`);
      onSuccess();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lỗi khi lưu đánh giá';
      showToast('error', 'Thất bại', message);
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
          <Form.Item name="action" label="Quyết định của Admin" rules={[{ required: true }]}> 
            <Select size="large">
              <Option value="approve">Đồng ý với AI (Approve)</Option>
              <Option value="reject">Từ chối / chỉnh nhãn (Reject / Override)</Option>
            </Select>
          </Form.Item>

          <Form.Item noStyle shouldUpdate={(prevValues, currentValues) => prevValues.action !== currentValues.action}>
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
