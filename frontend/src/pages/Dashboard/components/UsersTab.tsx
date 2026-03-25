import React, { useState } from 'react';
import { Typography, Space, AutoComplete, Input, Select, Button, Card, Table, Avatar, Tag, Dropdown } from 'antd';
import { UserAddOutlined, LockOutlined, DeleteOutlined, UnlockOutlined, EyeOutlined, SettingOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// Import Types từ Dashboard gốc
import { SystemUser } from '../Dashboard';
import { ThemeType } from '../../../theme/theme';
import { UserDetailModal } from '../modals/UserDetailModal';

const { Title, Text } = Typography;
const { Option } = Select;


interface UsersTabProps {
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark';
    systemUsers: SystemUser[];
    showToast: (type: 'success' | 'error', title: string, desc?: string) => void;
    toggleUserStatus: (userId: string) => void;
    changeUserRole: (userId: string, newRole: 'admin' | 'user') => void;
}

export const UsersTab: React.FC<UsersTabProps> = ({
    themeStyles, themeMode, systemUsers, showToast, toggleUserStatus, changeUserRole
}) => {
    const { t } = useTranslation();
    const { COLORS, SPACING, SHADOWS } = themeStyles;

    // Các State cục bộ được bưng từ Dashboard gốc sang
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [drawerUser, setDrawerUser] = useState<SystemUser | null>(null);
    const [userSearchText, setUserSearchText] = useState('');
    const [userOptions, setUserOptions] = useState<{ value: string, label: React.ReactNode }[]>([]);
    const [roleFilter, setRoleFilter] = useState('all');

    // Logic Auto-Complete
    const handleUserSearch = (value: string) => {
        setUserSearchText(value);
        if (!value) {
            setUserOptions([]);
            return;
        }
        const filtered = systemUsers.filter(u =>
            u.name.toLowerCase().includes(value.toLowerCase()) ||
            u.email.toLowerCase().includes(value.toLowerCase()) ||
            u.id.toLowerCase().includes(value.toLowerCase())
        );
        setUserOptions(filtered.map(u => ({
            value: u.id,
            label: (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong>{u.name}</Text>
                    <Text type="secondary" style={{ fontSize: '12px' }}>{u.id}</Text>
                </div>
            )
        })));
    };

    // Logic Lọc User
    const getFilteredUsers = () => {
        return systemUsers.filter(u => {
            const matchRole = roleFilter === 'all' || u.role === roleFilter;
            const matchSearch = u.name.toLowerCase().includes(userSearchText.toLowerCase()) ||
                u.email.toLowerCase().includes(userSearchText.toLowerCase()) ||
                u.id.toLowerCase().includes(userSearchText.toLowerCase());
            return matchRole && matchSearch;
        });
    };

    return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* HEADER & TOOLBAR */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <div>
                    <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>{t('user_mgmt_title')}</Title>
                    <Text style={{ color: COLORS.text.muted }}>{t('user_mgmt_desc')}</Text>
                </div>
                <Space>
                    <AutoComplete
                        options={userOptions}
                        onSearch={handleUserSearch}
                        onSelect={(val) => setUserSearchText(val)}
                        value={userSearchText}
                        style={{ width: 250 }}
                    >
                        <Input.Search size="large" placeholder={t('ph_search_user')} allowClear />
                    </AutoComplete>

                    <Select size="large" value={roleFilter} onChange={setRoleFilter} style={{ width: 150 }} variant="filled">
                        <Option value="all">{t('filter_role_all')}</Option>
                        <Option value="admin">{t('filter_role_admin')}</Option>
                        <Option value="user">{t('filter_role_user')}</Option>
                    </Select>

                    <Button size="large" type="primary" icon={<UserAddOutlined />} style={{ background: COLORS.primaryGradient, border: 'none' }} onClick={() => showToast('success', t('msg_create_user'), t('msg_create_user_desc'))}>
                        {t('btn_add_user')}
                    </Button>
                </Space>
            </div>

            {/* THANH THAO TÁC HÀNG LOẠT */}
            <AnimatePresence>
                {selectedRowKeys.length > 0 && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ marginBottom: '16px', padding: '12px 20px', background: themeMode === 'dark' ? 'rgba(56, 189, 248, 0.1)' : '#e0f2fe', border: `1px solid ${COLORS.primary}`, borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text strong style={{ color: COLORS.primary }}>{t('msg_selected_users', { count: selectedRowKeys.length })}</Text>
                        <Space>
                            <Button danger icon={<LockOutlined />}>{t('btn_block_bulk')}</Button>
                            <Button type="primary" danger icon={<DeleteOutlined />}>{t('btn_delete_bulk')}</Button>
                        </Space>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* BẢNG DỮ LIỆU */}
            <Card variant="borderless" style={{ borderRadius: '16px', boxShadow: SHADOWS.card, background: COLORS.surface, overflow: 'hidden' }}>
                <Table
                    dataSource={getFilteredUsers()}
                    rowKey="id"
                    pagination={{ pageSize: 5 }}
                    rowSelection={{
                        selectedRowKeys,
                        onChange: (newSelectedRowKeys) => setSelectedRowKeys(newSelectedRowKeys),
                    }}
                    columns={[
                        { title: 'ID', dataIndex: 'id', key: 'id', width: 80, render: (text: string) => <Text type="secondary" style={{ fontFamily: 'monospace' }}>{text}</Text> },
                        {
                            title: t('col_user_info'), key: 'user',
                            render: (_: unknown, record: SystemUser) => (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => { setDrawerUser(record); setIsDrawerOpen(true); }}>
                                    <Avatar style={{ backgroundColor: record.role === 'admin' ? COLORS.primaryGradient : (themeMode === 'dark' ? '#334155' : '#cbd5e1'), color: '#fff' }}>{record.name.charAt(0)}</Avatar>
                                    <div>
                                        <Text strong style={{ color: COLORS.text.main, display: 'block', transition: 'color 0.2s' }} className="hover-primary">{record.name}</Text>
                                        <Text style={{ color: COLORS.text.muted, fontSize: '12px' }}>{record.email}</Text>
                                    </div>
                                </div>
                            )
                        },
                        { title: t('col_role'), dataIndex: 'role', key: 'role', render: (text: string, record: SystemUser) => (<Select value={text} onChange={(val) => changeUserRole(record.id, val as 'admin' | 'user')} variant="borderless" style={{ width: 110 }}><Option value="admin"><Tag color="purple">Admin</Tag></Option><Option value="user"><Tag color="blue">User</Tag></Option></Select>) },
                        { title: t('col_status'), dataIndex: 'status', key: 'status', render: (text: string) => (<Tag color={text === 'active' ? 'success' : 'error'} style={{ fontWeight: 600 }}>{text === 'active' ? t('status_active') : t('status_blocked')}</Tag>) },
                        { title: t('col_last_login'), dataIndex: 'lastLogin', key: 'lastLogin', render: (text: string) => <Text style={{ color: COLORS.text.muted }}>{text}</Text> },
                        {
                            title: t('col_actions'), key: 'actions', width: 80, align: 'center',
                            render: (_: unknown, record: SystemUser) => (
                                <Dropdown trigger={['click']} menu={{
                                    items: [
                                        { key: '1', label: t('btn_view_details'), icon: <EyeOutlined />, onClick: () => { setDrawerUser(record); setIsDrawerOpen(true); } },
                                        { type: 'divider' },
                                        { key: '2', label: record.status === 'active' ? t('btn_block_this') : t('btn_unblock_this'), icon: record.status === 'active' ? <LockOutlined /> : <UnlockOutlined />, onClick: () => toggleUserStatus(record.id), danger: record.status === 'active' },
                                    ]
                                }}>
                                    <Button type="text" icon={<SettingOutlined />} />
                                </Dropdown>
                            )
                        }
                    ]}
                />
            </Card>

            <UserDetailModal
                isOpen={isDrawerOpen}
                selectedUser={drawerUser}
                onClose={() => setIsDrawerOpen(false)}
                themeStyles={themeStyles}
            />

        </motion.div>
    );
};