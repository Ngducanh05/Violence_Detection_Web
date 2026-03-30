import React, { useState } from 'react';
import { Modal, Form, Input, Select, Button } from 'antd';
import { ThemeType } from '../../../theme/theme';
import { reportApi } from '../../../services/report.service';

const { TextArea } = Input;

interface CreateReportModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  themeStyles: ThemeType;
}

export const CreateReportModal: React.FC<CreateReportModalProps> = ({ open, onClose, onSuccess, themeStyles }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { COLORS } = themeStyles;

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setLoading(true);
    try {
      await reportApi.create(values);
      await onSuccess();
      form.resetFields();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={<span style={{ color: COLORS.text.main }}>Tạo yêu cầu hỗ trợ / báo cáo mới</span>}
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>Hủy</Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit} style={{ background: COLORS.primaryGradient, border: 'none' }}>
          Gửi báo cáo
        </Button>,
      ]}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          message_type: 'support',
          target_type: 'other',
          category: 'general',
        }}
      >
        <Form.Item name="title" label="Tiêu đề" rules={[{ required: true, message: 'Nhập tiêu đề báo cáo' }]}>
          <Input placeholder="Ví dụ: AI nhận diện nhầm video" />
        </Form.Item>

        <Form.Item name="message_type" label="Loại yêu cầu" rules={[{ required: true }]}>
          <Select
            options={[
              { value: 'support', label: 'Hỗ trợ' },
              { value: 'bug', label: 'Lỗi hệ thống' },
              { value: 'complaint', label: 'Khiếu nại' },
            ]}
          />
        </Form.Item>

        <Form.Item name="target_type" label="Đối tượng liên quan" rules={[{ required: true }]}>
          <Select
            options={[
              { value: 'video', label: 'Video' },
              { value: 'session', label: 'Phiên phân tích' },
              { value: 'account', label: 'Tài khoản' },
              { value: 'other', label: 'Khác' },
            ]}
          />
        </Form.Item>

        <Form.Item name="category" label="Danh mục" rules={[{ required: true }]}>
          <Input placeholder="Ví dụ: false_positive, upload_error, support" />
        </Form.Item>

        <Form.Item name="description" label="Mô tả chi tiết" rules={[{ required: true, message: 'Nhập mô tả' }]}>
          <TextArea rows={5} placeholder="Mô tả rõ vấn đề để admin xử lý nhanh hơn." />
        </Form.Item>
      </Form>
    </Modal>
  );
};
