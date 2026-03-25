import React, { useState } from 'react';
import { Row, Col, Card, Typography, Input, Avatar, Button } from 'antd';
import { DatabaseOutlined, InboxOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// Gọi các Component hiệu ứng
import { AnimatedItem, AnimatedListContainer } from '../../../components/AnimatedList/AnimatedList';
import { ThemeType } from '../../../theme/theme';

// Import các Type và HistoryCard từ Dashboard gốc mà bạn vừa "export" ở Bước 1
import { AnalyzedVideo, SystemUser, HistoryCard } from '../Dashboard';

const { Title, Text } = Typography;

// Khai báo Prop an toàn, không có bóng dáng của 'any'
interface InventoryTabProps {
    themeStyles: ThemeType;
    themeMode: 'light' | 'dark';
    role: 'admin' | 'user';
    systemUsers: SystemUser[];
    videos: AnalyzedVideo[];
    fetchVideosFromApi: () => void;
    handleDeleteVideo: (id: string | number) => void;
    setSelectedVideo: (video: AnalyzedVideo) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
    themeStyles, themeMode, role, systemUsers, videos, fetchVideosFromApi, handleDeleteVideo, setSelectedVideo
}) => {
    const { t } = useTranslation();
    const { COLORS, SHADOWS, SPACING } = themeStyles;

    // Local State chỉ dùng trong Tab này, giúp Dashboard gốc nhẹ đi rất nhiều
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [searchUser, setSearchUser] = useState('');
    const [searchVideo, setSearchVideo] = useState('');

    // Hàm lọc Video đã được fix lại logic cho cả Admin và User
    const getFilteredVideos = () => {
        return videos.filter(v =>
            (role === 'admin' ? v.ownerId === selectedUserId : true) &&
            (v.fileName.toLowerCase().includes(searchVideo.toLowerCase()) || v.id.toString().toLowerCase().includes(searchVideo.toLowerCase()))
        );
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>
                    {role === 'admin' ? t('nav_global_video') : t('nav_inventory')}
                </Title>
                <Button onClick={fetchVideosFromApi} type="dashed">{t('refresh')}</Button>
            </div>

            {role === 'admin' ? (
                <Row gutter={[24, 24]}>
                    <Col xs={24} lg={8}>
                        <Card variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface, boxShadow: SHADOWS.card, height: '600px', display: 'flex', flexDirection: 'column' }}>
                            <Input.Search placeholder="Tìm người dùng..." value={searchUser} onChange={(e) => setSearchUser(e.target.value)} style={{ marginBottom: '16px' }} allowClear />
                            <div className="custom-scroll" style={{ flex: 1, overflowY: 'auto', paddingRight: '8px' }}>
                                {systemUsers.filter(u => u.name.toLowerCase().includes(searchUser.toLowerCase()) || u.id.toLowerCase().includes(searchUser.toLowerCase())).map(user => {
                                    const isActive = selectedUserId === user.id;
                                    return (
                                        <div key={user.id} onClick={() => setSelectedUserId(user.id)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', marginBottom: '8px', borderRadius: '12px', cursor: 'pointer', background: isActive ? COLORS.primaryGradient : (themeMode === 'dark' ? 'rgba(255,255,255,0.02)' : '#f8fafc'), border: `1px solid ${isActive ? 'transparent' : COLORS.border}`, color: isActive ? '#fff' : COLORS.text.main, transition: 'all 0.2s' }}>
                                            <Avatar style={{ backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : COLORS.primary }}>{user.name.charAt(0)}</Avatar>
                                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                                <Text strong style={{ color: isActive ? '#fff' : COLORS.text.main, display: 'block', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{user.name}</Text>
                                                <Text style={{ color: isActive ? 'rgba(255,255,255,0.8)' : COLORS.text.muted, fontSize: '12px' }}>{user.id}</Text>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    </Col>
                    <Col xs={24} lg={16}>
                        <Card variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface, boxShadow: SHADOWS.card, minHeight: '600px' }}>
                            {!selectedUserId ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '500px', opacity: 0.6 }}>
                                    <DatabaseOutlined style={{ fontSize: '64px', color: COLORS.text.muted, marginBottom: '20px' }} />
                                    <Title level={4} style={{ color: COLORS.text.main }}>Chưa chọn Người dùng</Title>
                                    <Text style={{ color: COLORS.text.muted }}>Vui lòng chọn một người dùng bên trái để xem video của họ.</Text>
                                </div>
                            ) : (
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '16px', borderBottom: `1px solid ${COLORS.border}` }}>
                                        <Text strong style={{ fontSize: '16px', color: COLORS.text.main }}>Video của: {systemUsers.find(u => u.id === selectedUserId)?.name}</Text>
                                        <Input.Search placeholder="Tìm ID hoặc Tên video..." value={searchVideo} onChange={(e) => setSearchVideo(e.target.value)} style={{ width: '250px' }} allowClear />
                                    </div>
                                    <AnimatedListContainer bgColor={COLORS.surface}>
                                        <Row gutter={[24, 24]}>
                                            {getFilteredVideos().map((vid, index) => (
                                                <Col xs={24} sm={12} key={vid.id}>
                                                    <AnimatedItem index={index}>
                                                        <HistoryCard data={vid} onDelete={handleDeleteVideo} onView={setSelectedVideo} themeStyles={themeStyles} />
                                                    </AnimatedItem>
                                                </Col>
                                            ))}
                                            {getFilteredVideos().length === 0 && (
                                                <div style={{ width: '100%', textAlign: 'center', color: COLORS.text.muted, padding: '60px 20px' }}>
                                                    <InboxOutlined style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
                                                    <div style={{ fontSize: '16px' }}>{searchVideo ? "Không tìm thấy video nào." : t('empty_video')}</div>
                                                </div>
                                            )}
                                        </Row>
                                    </AnimatedListContainer>
                                </div>
                            )}
                        </Card>
                    </Col>
                </Row>
            ) : (
                <Row gutter={[24, 24]}>
                    {getFilteredVideos().map((vid, index) => (
                        <Col xs={24} sm={12} key={vid.id}>
                            <AnimatedItem index={index}>
                                <HistoryCard data={vid} onDelete={handleDeleteVideo} onView={setSelectedVideo} themeStyles={themeStyles} />
                            </AnimatedItem>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );
};