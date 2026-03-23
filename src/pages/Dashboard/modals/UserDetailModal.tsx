// FILE: src/pages/Dashboard/modals/UserDetailModal.tsx
import React from 'react';
import { Modal, Tabs, Table, Descriptions, Tag, Typography } from 'antd';
import { ThemeType } from '../../../theme/theme';

const { Text } = Typography;

interface UserDetailModalProps {
    isOpen: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    selectedUser: any | null;
    onClose: () => void;
    themeStyles: ThemeType;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
    isOpen, selectedUser, onClose, themeStyles
}) => {
    if (!selectedUser) return null;

    const { COLORS } = themeStyles;

    // Usecase C5: View Login Attempts (Cột giao diện chuẩn chờ API)
    const loginColumns = [
        { title: 'Thời gian', dataIndex: 'timestamp', key: 'timestamp' },
        { title: 'IP Address', dataIndex: 'ip', key: 'ip' },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => <Tag color={status === 'success' ? 'success' : 'error'}>{status?.toUpperCase()}</Tag>
        }
    ];

    // Usecase C6: View Audit Logs (Cột giao diện chuẩn chờ API)
    const auditColumns = [
        { title: 'Thời gian', dataIndex: 'timestamp', key: 'timestamp' },
        { title: 'Hành động', dataIndex: 'action', key: 'action' },
        { title: 'Mô tả chi tiết', dataIndex: 'details', key: 'details' }
    ];

    return (
        <Modal
            title={<span style={{ color: COLORS.text.main, fontSize: '18px' }}>Chi tiết người dùng: {selectedUser.username}</span>}
            open={isOpen}
            onCancel={onClose}
            footer={null}
            width={800}
            destroyOnClose
            styles={{ header: { borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '16px' } }}
        >
            <Tabs defaultActiveKey="1" style={{ marginTop: '16px' }}>

                {/* Usecase C2: View User Detail */}
                <Tabs.TabPane tab="Thông tin chung" key="1">
                    <Descriptions bordered column={1} size="small" style={{ background: COLORS.surface }}>
                        <Descriptions.Item label="ID hệ thống"><Text strong>{selectedUser.id}</Text></Descriptions.Item>
                        <Descriptions.Item label="Email">{selectedUser.email}</Descriptions.Item>
                        <Descriptions.Item label="Quyền hạn (Role)">
                            <Tag color={selectedUser.role === 'admin' ? 'purple' : 'blue'}>{selectedUser.role?.toUpperCase()}</Tag>
                        </Descriptions.Item>
                        <Descriptions.Item label="Trạng thái">
                            <Tag color={selectedUser.status === 'active' ? 'success' : 'error'}>{selectedUser.status?.toUpperCase()}</Tag>
                        </Descriptions.Item>
                    </Descriptions>
                </Tabs.TabPane>

                {/* Usecase C5: View Login Attempts */}
                <Tabs.TabPane tab="Lịch sử đăng nhập" key="2">
                    <Table
                        dataSource={[]} // Trống, chờ Backend đổ API
                        columns={loginColumns}
                        rowKey="id"
                        locale={{ emptyText: 'Chưa có dữ liệu đăng nhập từ API' }}
                        pagination={{ pageSize: 5 }}
                    />
                </Tabs.TabPane>

                {/* Usecase C6: View Audit Logs */}
                <Tabs.TabPane tab="Lịch sử thao tác" key="3">
                    <Table
                        dataSource={[]} // Trống, chờ Backend đổ API
                        columns={auditColumns}
                        rowKey="id"
                        locale={{ emptyText: 'Chưa có dữ liệu thao tác từ API' }}
                        pagination={{ pageSize: 5 }}
                    />
                </Tabs.TabPane>

            </Tabs>
        </Modal>
    );
};