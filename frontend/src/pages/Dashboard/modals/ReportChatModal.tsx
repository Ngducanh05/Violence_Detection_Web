import React, { useState, useEffect } from 'react';
import { Modal, Typography, Input, Button, Space, Select, Tag, message, Spin, Empty } from 'antd';
import { SendOutlined, SaveOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ThemeType } from '../../../theme/theme';
import { reportApi, ReportDetail } from '../../../services/report.service';
import type { ReportItem, SystemUser } from '../../../types/database';

const { Text } = Typography;
const { Option } = Select;

interface ReportChatModalProps {
  isOpen: boolean;
  report: ReportItem | null;
  onClose: () => void;
  onChanged?: () => Promise<void> | void;
  role: 'admin' | 'user';
  systemUsers?: SystemUser[];
  themeStyles: ThemeType;
}

export const ReportChatModal: React.FC<ReportChatModalProps> = ({
  isOpen,
  report,
  onClose,
  onChanged,
  role,
  systemUsers = [],
  themeStyles,
}) => {
  const { t } = useTranslation();
  const { COLORS } = themeStyles;

  const [status, setStatus] = useState<'open' | 'in_progress' | 'resolved' | 'closed'>('open');
  const [assignee, setAssignee] = useState<string>('unassigned');
  const [isSaving, setIsSaving] = useState(false);
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const adminOptions = systemUsers.filter((user) => user.role === 'admin');

  useEffect(() => {
    const fetchDetail = async () => {
      if (!report || !isOpen) return;
      setLoading(true);
      try {
        const data = await reportApi.detail(report.id, role === 'admin');
        setDetail(data);
        setStatus(data.status);
        setAssignee('unassigned');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Không tải được chi tiết báo cáo';
        message.error(msg);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [report, isOpen, role]);

  const refreshDetail = async () => {
    if (!report) return;
    const data = await reportApi.detail(report.id, role === 'admin');
    setDetail(data);
  };

  const handleSaveModeration = async () => {
    if (!report || role !== 'admin') return;
    setIsSaving(true);
    try {
      if (assignee !== 'unassigned') {
        await reportApi.assign(report.id, assignee);
      }
      await reportApi.updateStatus(report.id, status);
      await refreshDetail();
      await onChanged?.();
      message.success({
        content: `Đã lưu cập nhật cho báo cáo: ${report.id}`,
        key: 'save_mod',
        style: { marginTop: '10vh' },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi khi lưu báo cáo';
      message.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendReply = async () => {
    if (!report || !replyText.trim()) return;
    try {
      await reportApi.reply(report.id, replyText.trim(), role === 'admin');
      setReplyText('');
      await refreshDetail();
      await onChanged?.();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Không gửi được tin nhắn';
      message.error(msg);
    }
  };

  if (!report) return null;

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '24px' }}>
          <SafetyCertificateOutlined style={{ color: COLORS.primary, fontSize: '20px' }} />
          <span style={{ color: COLORS.text.main, fontSize: '18px' }}>
            {t('modal_report_detail') || 'Kiểm duyệt Báo cáo:'} {report.id}
          </span>
        </div>
      }
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={850}
      destroyOnClose
      styles={{
        header: { paddingBottom: '16px', borderBottom: `1px solid ${COLORS.border}` },
        body: { padding: 0 },
      }}
    >
      {role === 'admin' && (
        <div style={{ padding: '16px 24px', background: 'rgba(99, 102, 241, 0.05)', borderBottom: `1px solid ${COLORS.border}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <Space size="large" wrap>
              <div>
                <Text type="secondary" style={{ display: 'block', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>Trạng thái xử lý</Text>
                <Select value={status} onChange={setStatus} style={{ width: 160 }}>
                  <Option value="open"><Tag color="error">Mở (Open)</Tag></Option>
                  <Option value="in_progress"><Tag color="processing">Đang xử lý</Tag></Option>
                  <Option value="resolved"><Tag color="success">Đã giải quyết</Tag></Option>
                  <Option value="closed"><Tag color="default">Đóng (Closed)</Tag></Option>
                </Select>
              </div>

              <div>
                <Text type="secondary" style={{ display: 'block', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>Người phụ trách</Text>
                <Select value={assignee} onChange={setAssignee} style={{ width: 220 }}>
                  <Option value="unassigned">-- Chưa phân công --</Option>
                  {adminOptions.map((admin) => (
                    <Option key={admin.id} value={admin.id}>{admin.name}</Option>
                  ))}
                </Select>
              </div>
            </Space>

            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={isSaving}
              onClick={handleSaveModeration}
              style={{ background: COLORS.primaryGradient, border: 'none', fontWeight: 600, height: '40px', borderRadius: '8px' }}
            >
              Lưu quyết định
            </Button>
          </div>
        </div>
      )}

      <div style={{ padding: '24px', height: '420px', display: 'flex', flexDirection: 'column', background: COLORS.surface }}>
        <div style={{ marginBottom: '16px' }}>
          <Text strong style={{ color: COLORS.text.main, display: 'block' }}>{detail?.title || report.title}</Text>
          <Text type="secondary">{detail?.description || report.description}</Text>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', marginBottom: '16px', paddingRight: '8px' }} className="custom-scroll">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}><Spin /></div>
          ) : !detail || detail.messages.length === 0 ? (
            <Empty description="Chưa có trao đổi nào" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {detail.messages.map((item) => {
                const mine = role === 'admin' ? adminOptions.some((u) => u.id === item.sender_user_id) : false;
                const alignRight = role === 'admin' ? mine : item.sender_user_id !== detail.reporter_user_id;
                return (
                  <div key={item.id} style={{ textAlign: alignRight ? 'right' : 'left' }}>
                    <div style={{
                      background: alignRight ? COLORS.primaryGradient : (themeStyles.COLORS.surface === '#fff' ? '#f1f5f9' : 'rgba(255,255,255,0.08)'),
                      color: alignRight ? '#fff' : COLORS.text.main,
                      padding: '12px 16px',
                      borderRadius: alignRight ? '16px 16px 0 16px' : '16px 16px 16px 0',
                      display: 'inline-block',
                      maxWidth: '75%',
                      boxShadow: alignRight ? '0 4px 10px rgba(99, 102, 241, 0.2)' : 'none',
                    }}>
                      <Text style={{ color: alignRight ? 'rgba(255,255,255,0.8)' : COLORS.text.muted, fontSize: '11px', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                        {alignRight ? (role === 'admin' ? 'Admin' : 'Bạn') : (role === 'admin' ? 'User' : 'Admin')} • {new Date(item.created_at).toLocaleString()}
                      </Text>
                      {item.message}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Input
            size="large"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onPressEnter={handleSendReply}
            placeholder={role === 'admin' ? 'Nhập tin nhắn phản hồi cho người dùng...' : 'Gửi tin nhắn cho Admin...'}
            style={{ borderRadius: '24px', background: 'transparent', borderColor: COLORS.border, color: COLORS.text.main }}
          />
          <Button
            type="primary"
            shape="circle"
            size="large"
            icon={<SendOutlined />}
            onClick={handleSendReply}
            style={{ background: COLORS.primaryGradient, border: 'none', boxShadow: '0 4px 10px rgba(99, 102, 241, 0.3)' }}
          />
        </div>
      </div>
    </Modal>
  );
};
