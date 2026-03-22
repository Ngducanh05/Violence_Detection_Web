import React, { useState, useEffect, useCallback } from 'react';
import { Typography, Row, Col, Avatar, Tag, Divider, Input, Button, Card, Form, message } from 'antd';
import { LockOutlined, SaveOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { SpotlightCard } from '../../../components/SpotlightCard/SpotlightCard';
import { ThemeType } from '../../../theme/theme';
import axiosClient from '../../../api/axiosClient';

const { Title, Text } = Typography;

// Định nghĩa kiểu dữ liệu chuẩn xác cho form
interface UserProfile {
    username: string;
    email: string;
    phone?: string;
}

interface UpdatePasswordRequest {
    current_password: string;
    new_password: string;
}

interface ProfileTabProps {
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark';
    role: 'admin' | 'user';
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
    themeStyles, themeMode, role, showToast
}) => {
    const { t } = useTranslation();
    const { COLORS, SHADOWS, SPACING } = themeStyles;

    const [generalForm] = Form.useForm();
    const [passwordForm] = Form.useForm();

    const [profileTab, setProfileTab] = useState<'general' | 'security'>('general');
    const [loading, setLoading] = useState(false);
    const [loadingPassword, setLoadingPassword] = useState(false);
    const [userData, setUserData] = useState<UserProfile | null>(null);

    // KẾT NỐI API: Lấy thông tin cá nhân
    const fetchUserData = useCallback(async () => {
        try {
            const response = await axiosClient.get('/profile/me');
            setUserData(response.data);
            generalForm.setFieldsValue(response.data);
        } catch (err) {
            console.error("Lỗi lấy Profile:", err);
        }
    }, [generalForm]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    // KẾT NỐI API: Cập nhật thông tin chung
    const handleUpdateProfile = async (values: UserProfile) => {
        setLoading(true);
        try {
            await axiosClient.put('/profile/me', {
                username: values.username,
                phone: values.phone
            });
            showToast('success', t('msg_saved') || "Đã cập nhật thông tin cá nhân.");
            fetchUserData();
        } catch {
            message.error("Cập nhật thất bại.");
        } finally {
            setLoading(false);
        }
    };

    // KẾT NỐI API: Đổi mật khẩu
    const handleUpdatePassword = async (values: UpdatePasswordRequest) => {
        setLoadingPassword(true);
        try {
            await axiosClient.put('/profile/me/password', values);
            showToast('success', "Thành công", "Mật khẩu đã được thay đổi.");
            passwordForm.resetFields();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
            const errorMsg = err.response?.data?.detail || "Lỗi cập nhật mật khẩu.";
            message.error(errorMsg);
        } finally {
            setLoadingPassword(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <style>{`.no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>

            <Title level={2} style={{ color: COLORS.text.main, marginBottom: SPACING.xl }}>{t('nav_profile') || 'Hồ sơ cá nhân'}</Title>

            <Row gutter={[32, 32]}>
                {/* CỘT TRÁI: THẺ ĐỊNH DANH AVATAR */}
                <Col xs={24} md={8}>
                    <SpotlightCard
                        spotlightColor={themeMode === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(99, 102, 241, 0.15)'}
                        style={{ borderRadius: '16px', boxShadow: SHADOWS.card, background: COLORS.surface, position: 'sticky', top: '90px', padding: '24px' }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                            <Avatar size={100} style={{ backgroundColor: role === 'admin' ? COLORS.primaryGradient : (themeMode === 'dark' ? '#334155' : '#cbd5e1'), fontSize: '40px', border: `4px solid ${COLORS.background}`, marginBottom: '16px' }}>
                                {userData?.username?.charAt(0).toUpperCase() || (role === 'admin' ? 'A' : 'U')}
                            </Avatar>
                            <Title level={4} style={{ margin: 0, color: COLORS.text.main }}>{userData?.username || 'Đang tải...'}</Title>
                            <Text style={{ color: COLORS.text.muted, marginBottom: '12px' }}>{userData?.email}</Text>
                            <Tag color={role === 'admin' ? 'purple' : 'blue'}>{role === 'admin' ? t('role_admin') : t('role_user')}</Tag>
                            <Divider style={{ borderColor: COLORS.border }} />
                            <Text type="secondary" style={{ fontSize: '12px' }}>Trạng thái: Trực tuyến</Text>
                        </div>
                    </SpotlightCard>
                </Col>

                {/* CỘT PHẢI: FORM CHỈNH SỬA */}
                <Col xs={24} md={16}>
                    <div className="no-scrollbar" style={{ display: 'flex', gap: '24px', borderBottom: `1px solid ${COLORS.border}`, marginBottom: '24px', overflowX: 'auto' }}>
                        {[
                            { id: 'general', label: 'TỔNG QUAN' },
                            { id: 'security', label: 'BẢO MẬT' }
                        ].map((tab) => (
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            <div key={tab.id} onClick={() => setProfileTab(tab.id as any)} style={{ paddingBottom: '12px', cursor: 'pointer', position: 'relative', color: profileTab === tab.id ? COLORS.primary : COLORS.text.muted, fontWeight: profileTab === tab.id ? 600 : 400 }}>
                                {tab.label}
                                {profileTab === tab.id && <motion.div layoutId="underline" style={{ position: 'absolute', bottom: -1, left: 0, right: 0, height: 2, background: COLORS.primaryGradient }} />}
                            </div>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div key={profileTab} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>

                            {/* TAB TỔNG QUAN */}
                            {profileTab === 'general' && (
                                <Card variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface }}>
                                    <Form form={generalForm} layout="vertical" onFinish={handleUpdateProfile}>
                                        <Row gutter={16}>
                                            <Col span={12}>
                                                <Form.Item name="username" label={<Text strong style={{ color: COLORS.text.main }}>Họ và tên</Text>} rules={[{ required: true }]}>
                                                    <Input size="large" style={{ background: themeMode === 'dark' ? '#0f172a' : '#fff', color: COLORS.text.main, borderColor: COLORS.border }} />
                                                </Form.Item>
                                            </Col>
                                            <Col span={12}>
                                                <Form.Item name="phone" label={<Text strong style={{ color: COLORS.text.main }}>Số điện thoại</Text>}>
                                                    <Input size="large" style={{ background: themeMode === 'dark' ? '#0f172a' : '#fff', color: COLORS.text.main, borderColor: COLORS.border }} />
                                                </Form.Item>
                                            </Col>
                                        </Row>
                                        <Form.Item name="email" label={<Text strong style={{ color: COLORS.text.main }}>Email</Text>}>
                                            <Input size="large" disabled style={{ background: themeMode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f1f5f9', color: COLORS.text.muted, borderColor: COLORS.border }} />
                                        </Form.Item>
                                        <div style={{ textAlign: 'right' }}>
                                            <Button type="primary" size="large" icon={<SaveOutlined />} loading={loading} htmlType="submit" style={{ background: COLORS.primaryGradient, border: 'none', borderRadius: '8px' }}>
                                                Lưu thay đổi
                                            </Button>
                                        </div>
                                    </Form>
                                </Card>
                            )}

                            {/* TAB BẢO MẬT */}
                            {profileTab === 'security' && (
                                <Card variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface }}>
                                    <Title level={5} style={{ marginBottom: '24px', color: COLORS.text.main }}><SafetyCertificateOutlined /> Thay đổi mật khẩu</Title>
                                    <Form form={passwordForm} layout="vertical" onFinish={handleUpdatePassword}>
                                        <Form.Item name="current_password" label={<Text strong style={{ color: COLORS.text.main }}>Mật khẩu hiện tại</Text>} rules={[{ required: true, message: 'Vui lòng nhập mật khẩu cũ' }]}>
                                            <Input.Password size="large" prefix={<LockOutlined style={{ color: COLORS.text.muted }} />} style={{ background: themeMode === 'dark' ? '#0f172a' : '#fff', borderColor: COLORS.border }} />
                                        </Form.Item>

                                        <Form.Item name="new_password" label={<Text strong style={{ color: COLORS.text.main }}>Mật khẩu mới</Text>} rules={[{ required: true, message: 'Vui lòng nhập mật khẩu mới' }, { min: 6, message: 'Ít nhất 6 ký tự' }]}>
                                            <Input.Password size="large" prefix={<LockOutlined style={{ color: COLORS.text.muted }} />} style={{ background: themeMode === 'dark' ? '#0f172a' : '#fff', borderColor: COLORS.border }} />
                                        </Form.Item>

                                        <div style={{ textAlign: 'right', marginTop: '32px' }}>
                                            <Button type="primary" size="large" loading={loadingPassword} htmlType="submit" style={{ background: COLORS.primaryGradient, border: 'none', borderRadius: '8px', padding: '0 40px' }}>
                                                Cập nhật mật khẩu
                                            </Button>
                                        </div>
                                    </Form>
                                </Card>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </Col>
            </Row>
        </motion.div>
    );
};