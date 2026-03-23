// FILE: src/pages/Dashboard/modals/ReportChatModal.tsx
import React, { useState, useEffect } from 'react';
import { Modal, Typography, Input, Button, Space, Select, Tag, message } from 'antd';
import { SendOutlined, SaveOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { ThemeType } from '../../../theme/theme';

const { Text } = Typography;
const { Option } = Select;

interface ReportChatModalProps {
    isOpen: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    report: any; // Nhận dữ liệu báo cáo được chọn
    onClose: () => void;
    role: 'admin' | 'user';
    themeStyles: ThemeType;
}

export const ReportChatModal: React.FC<ReportChatModalProps> = ({
    isOpen, report, onClose, role, themeStyles
}) => {
    const { t } = useTranslation();
    const { COLORS } = themeStyles;

    // STATE: Quản lý công cụ của Admin
    const [status, setStatus] = useState('open');
    const [assignee, setAssignee] = useState('unassigned');
    const [isSaving, setIsSaving] = useState(false);

    // Cập nhật state khi mở báo cáo mới
    useEffect(() => {
        if (report) {
            setStatus(report.status || 'open');
            setAssignee(report.assignee || 'unassigned');
        }
    }, [report]);

    // HÀM XỬ LÝ: Usecase F6 & F7 (Lưu hành động điều độ)
    const handleSaveModeration = async () => {
        setIsSaving(true);
        try {
            // [API CHUẨN TƯƠNG LAI]
            // await axiosClient.patch(`/reports/${report.id}/moderation`, { status, assignee });

            // Giả lập server xử lý
            await new Promise(res => setTimeout(res, 800));

            message.success({
                content: `Đã lưu cập nhật cho báo cáo: ${report.id}`,
                key: 'save_mod',
                style: { marginTop: '10vh' }
            });
            onClose();
        } catch {
            message.error('Lỗi khi lưu báo cáo!');
        } finally {
            setIsSaving(false);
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
                body: { padding: 0 }
            }}
        >
            {/* 🛠️ THANH CÔNG CỤ ADMIN (Chỉ hiện khi role === 'admin') */}
            {role === 'admin' && (
                <div style={{ padding: '16px 24px', background: 'rgba(99, 102, 241, 0.05)', borderBottom: `1px solid ${COLORS.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                        <Space size="large" wrap>
                            {/* Usecase F4: Update Status */}
                            <div>
                                <Text type="secondary" style={{ display: 'block', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>Trạng thái xử lý (F4)</Text>
                                <Select value={status} onChange={setStatus} style={{ width: 140 }}>
                                    <Option value="open"><Tag color="error">Mở (Open)</Tag></Option>
                                    <Option value="in_progress"><Tag color="processing">Đang xử lý</Tag></Option>
                                    <Option value="resolved"><Tag color="success">Đã giải quyết</Tag></Option>
                                    <Option value="closed"><Tag color="default">Đóng (Closed)</Tag></Option>
                                </Select>
                            </div>

                            {/* Usecase F3: Assign Report */}
                            <div>
                                <Text type="secondary" style={{ display: 'block', fontSize: '12px', marginBottom: '6px', fontWeight: 600 }}>Người phụ trách (F3)</Text>
                                <Select value={assignee} onChange={setAssignee} style={{ width: 180 }}>
                                    <Option value="unassigned">-- Chưa phân công --</Option>
                                    <Option value="admin_lilo">Admin: Lilo</Option>
                                    <Option value="mod_alex">Mod: Alex</Option>
                                </Select>
                            </div>
                        </Space>

                        {/* Usecase F6: Record Moderation Action */}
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

            {/* 💬 KHU VỰC TRAO ĐỔI (CHAT) BÊN DƯỚI */}
            <div style={{ padding: '24px', height: '400px', display: 'flex', flexDirection: 'column', background: COLORS.surface }}>
                <div style={{ flex: 1, overflowY: 'auto', marginBottom: '16px', paddingRight: '8px' }} className="custom-scroll">

                    {/* Tin nhắn mẫu của hệ thống / người dùng */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ background: '#f1f5f9', color: '#334155', padding: '12px 16px', borderRadius: '16px 16px 16px 0', display: 'inline-block', maxWidth: '75%' }}>
                                <Text style={{ color: '#64748b', fontSize: '11px', display: 'block', marginBottom: '4px', fontWeight: 600 }}>User (Người báo cáo) • Hôm qua</Text>
                                Video {report.fileName || 'này'} có dấu hiệu bất thường, hệ thống AI báo bạo lực nhưng tôi thấy đây chỉ là cảnh phim. Admin kiểm tra lại giúp!
                            </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                            <div style={{ background: COLORS.primaryGradient, color: '#fff', padding: '12px 16px', borderRadius: '16px 16px 0 16px', display: 'inline-block', maxWidth: '75%', boxShadow: '0 4px 10px rgba(99, 102, 241, 0.2)' }}>
                                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', display: 'block', marginBottom: '4px', fontWeight: 600 }}>Hệ thống • Vừa xong</Text>
                                Báo cáo đã được ghi nhận. Quản trị viên đang xem xét phân tích AI.
                            </div>
                        </div>
                    </div>

                </div>

                {/* Ô nhập tin nhắn */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <Input
                        size="large"
                        placeholder={role === 'admin' ? "Nhập tin nhắn phản hồi cho người dùng..." : "Gửi tin nhắn cho Admin..."}
                        style={{ borderRadius: '24px', background: 'transparent', borderColor: COLORS.border, color: COLORS.text.main }}
                    />
                    <Button
                        type="primary" shape="circle" size="large" icon={<SendOutlined />}
                        style={{ background: COLORS.primaryGradient, border: 'none', boxShadow: '0 4px 10px rgba(99, 102, 241, 0.3)' }}
                    />
                </div>
            </div>
        </Modal>
    );
};