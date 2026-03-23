// FILE: src/pages/Dashboard/Dashboard.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Layout, Card, Button, Typography, Tag, message, Avatar, Modal, Switch, Select, ConfigProvider, theme, notification, Dropdown, MenuProps } from 'antd';
import {
    CloudUploadOutlined, DatabaseOutlined, FileTextOutlined, UserOutlined, LogoutOutlined, DeleteOutlined,
    SafetyCertificateOutlined, CheckCircleFilled, ExclamationCircleFilled, GlobalOutlined, TeamOutlined, ExperimentOutlined, PlayCircleOutlined
} from '@ant-design/icons';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// 1. IMPORT STORE & THEME
import { useAppStore } from '../../store/store';
import { getTheme, type ThemeType } from '../../theme/theme';

// 2. IMPORT COMPONENTS
import { OverviewTab } from './components/OverviewTab';
import { WorkspaceTab } from './components/WorkspaceTab';
import { InventoryTab } from './components/InventoryTab';
import { UsersTab } from './components/UsersTab';
import { ReportsTab } from './components/ReportsTab';
import { MLReviewTab } from './components/MLReviewTab';
import { VideoDetailModal } from './modals/VideoDetailModal';
import { ReportChatModal } from './modals/ReportChatModal';
import { ActivityData } from '../../components/charts/ActivityChart';
import { PieChartData } from '../../components/charts/ViolencePieChart';
import { ProfileTab } from './components/ProfileTab';

// 3. XUẤT KHẨU TYPE TỪ DATABASE ĐỂ CÁC COMPONENT CON KHÔNG BỊ LỖI
export type { AnalyzedVideo, ReportItem, MLEvent, SystemUser } from '../../types/database';
import type { AnalyzedVideo, ReportItem, MLEvent, SystemUser } from '../../types/database';

const { Content } = Layout;
const { Text } = Typography;
const { Option } = Select;

const containerVariants: Variants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } }, exit: { opacity: 0, y: 20, transition: { duration: 0.2 } } };
const itemVariants: Variants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100, damping: 15 } } };

interface DashboardProps {
    onExit: () => void;
    onOpenAuth: () => void;
}

interface NavItemProps {
    icon: React.ReactNode; label: string; id: string; activeTab: string;
    onClick: (id: string) => void; themeStyles: ThemeType;
}

// BỘ COMPONENT DÙNG CHUNG CỦA DASHBOARD
const ScrollbarStyles = ({ themeMode, primaryColor }: { themeMode: 'light' | 'dark'; primaryColor: string }) => (
    <style>{`.custom-scroll::-webkit-scrollbar { width: 8px; height: 8px; } .custom-scroll::-webkit-scrollbar-track { background: transparent; margin: 4px 0; } .custom-scroll::-webkit-scrollbar-thumb { background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'}; border-radius: 4px; } .custom-scroll::-webkit-scrollbar-thumb:hover { background: ${primaryColor}; }`}</style>
);

const NavItem: React.FC<NavItemProps> = ({ icon, label, id, activeTab, onClick, themeStyles }) => {
    const isActive = activeTab === id; const { COLORS, SPACING } = themeStyles;
    return (<motion.div onClick={() => onClick(id)} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', padding: `0 ${SPACING.md}`, height: '100%', position: 'relative', color: isActive ? COLORS.primary : COLORS.text.muted, fontWeight: isActive ? 600 : 500 }} initial="rest" whileHover="hover"><motion.div variants={{ rest: { scale: 1 }, hover: { scale: 1.1 } }} style={{ fontSize: '20px', marginRight: SPACING.sm }}>{icon}</motion.div><motion.div variants={{ rest: { width: 0, opacity: 0, x: -5 }, hover: { width: 'auto', opacity: 1, x: 0 } }} style={{ whiteSpace: 'nowrap', fontSize: '14px', overflow: 'hidden' }}>{label}</motion.div>{isActive && (<motion.div layoutId="underline" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: COLORS.primaryGradient }} />)}</motion.div>);
};

export const TimelineBar = ({ timeline, colors, height = '6px' }: { timeline: ('safe' | 'violence')[], colors: ThemeType['COLORS'], height?: string }) => (
    <div style={{ display: 'flex', height: height, width: '100%', marginTop: '8px', borderRadius: '4px', overflow: 'hidden', gap: '2px' }}>{timeline.map((status, index) => (<div key={index} style={{ flex: 1, background: status === 'violence' ? colors.status.danger : colors.status.success, opacity: 0.8 }} title={`Segment ${index + 1}: ${status.toUpperCase()}`} />))}</div>
);

export const HistoryCard: React.FC<{ data: AnalyzedVideo; onDelete: (id: string | number) => void; onView: (data: AnalyzedVideo) => void; themeStyles: ThemeType }> = ({ data, onDelete, onView, themeStyles }) => {
    const [isHovered, setIsHovered] = useState(false); const videoRef = useRef<HTMLVideoElement>(null); const { COLORS, SPACING, SHADOWS } = themeStyles;
    useEffect(() => { if (isHovered && videoRef.current) videoRef.current.play().catch(() => { }); else if (videoRef.current) { videoRef.current.pause(); videoRef.current.currentTime = 0; } }, [isHovered]);
    if (data.isDeleted) return null;
    return (
        <Card hoverable onClick={() => onView(data)} style={{ borderRadius: '16px', overflow: 'hidden', border: `1px solid ${COLORS.border}`, boxShadow: isHovered ? SHADOWS.hover : SHADOWS.card, background: COLORS.surface, transition: 'all 0.3s ease' }} styles={{ body: { padding: SPACING.md } }} cover={<div style={{ position: 'relative', height: 160, overflow: 'hidden', background: '#000', borderBottom: `1px solid ${COLORS.border}` }} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}><img src={data.thumb || 'https://via.placeholder.com/300x160?text=No+Image'} alt={data.fileName} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isHovered ? 0 : 1, transition: 'opacity 0.3s' }} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII='; }} /><video ref={videoRef} src={data.videoUrl} muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isHovered ? 1 : 0, transition: 'opacity 0.3s', position: 'absolute', top: 0, left: 0 }} /><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: isHovered ? 1 : 0, transition: 'opacity 0.3s', pointerEvents: 'none' }}><PlayCircleOutlined style={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} /></div><Tag color={data.status === 'violence' ? 'error' : 'success'} style={{ position: 'absolute', top: 10, right: 10, borderRadius: '6px', border: 'none', fontWeight: 600 }}>{data.status === 'violence' ? `DETECTED ${data.violenceScore}%` : 'SAFE'}</Tag><Button type="text" danger icon={<DeleteOutlined />} onClick={(e) => { e.stopPropagation(); onDelete(data.id); }} style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(255,255,255,0.9)', borderRadius: '50%' }} /></div>}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ flex: 1 }}><Text strong style={{ color: COLORS.text.main, fontSize: '15px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{data.fileName}</Text><Text style={{ color: COLORS.text.muted, fontSize: '12px' }}>{new Date(data.timestamp).toLocaleString()}</Text></div>{data.status === 'violence' ? <ExclamationCircleFilled style={{ color: COLORS.status.danger, fontSize: 18 }} /> : <CheckCircleFilled style={{ color: COLORS.status.success, fontSize: 18 }} />}</div>
            {data.timeline && data.timeline.length > 0 && <TimelineBar timeline={data.timeline} colors={COLORS} />}
        </Card>
    );
};

// ==========================================
// THÂN CHÍNH CỦA DASHBOARD
// ==========================================
export const Dashboard: React.FC<DashboardProps> = ({ onExit }) => {
    const { activeTab, setActiveTab, themeMode, toggleTheme, language, setLanguage, isLoggedIn, role, logout, triggerFreeze, navigateTo } = useAppStore();
    const { t, i18n } = useTranslation();

    const currentTheme = getTheme(themeMode);
    const { COLORS, SPACING, FONTS } = currentTheme;

    const [messageApi, contextHolderMessage] = message.useMessage();
    const [modal, contextHolderModal] = Modal.useModal();
    const [notificationApi, contextHolderNotification] = notification.useNotification();

    // TOÀN BỘ DATA KHỞI TẠO BẰNG RỖNG (CLEAN CODE)
    const [videos, setVideos] = useState<AnalyzedVideo[]>([]);
    const [reports, setReports] = useState<ReportItem[]>([]);
    const [mlEvents] = useState<MLEvent[]>([]);
    const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);

    // Đã dùng setActivityData và setPieData trong useEffect để fix lỗi "never used"
    const [activityData, setActivityData] = useState<ActivityData[]>([]);
    const [pieData, setPieData] = useState<PieChartData[]>([]);

    const [selectedVideo, setSelectedVideo] = useState<AnalyzedVideo | null>(null);
    const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);

    // GỌI API LẤY DỮ LIỆU TỔNG QUAN KHI VÀO TRANG
    useEffect(() => {
        if (!isLoggedIn) {
            navigateTo('auth');
            return;
        }

        const fetchDashboardData = async () => {
            try {
                // CHUẨN BỊ SẴN CÁC ĐƯỜNG DẪN API CHO BE
                // const [videosRes, reportsRes, statsRes] = await Promise.all([
                //     axiosClient.get('/videos'),
                //     axiosClient.get('/reports'),
                //     axiosClient.get('/stats/overview')
                // ]);
                // setVideos(videosRes.data || []);
                // setReports(reportsRes.data || []);
                // setActivityData(statsRes.data.activity || []);
                // setPieData(statsRes.data.pie || []);

                // Set tạm dữ liệu rỗng để xoá cảnh báo chưa sử dụng biến
                setActivityData([]);
                setPieData([]);
            } catch (err) {
                console.error("Lỗi lấy dữ liệu Dashboard:", err);
            }
        };

        fetchDashboardData();
    }, [isLoggedIn, navigateTo, role]);

    const showToast = (type: 'success' | 'error', title: string, desc?: string) => {
        notificationApi.open({ message: <span style={{ color: type === 'success' ? '#4ade80' : '#f87171', fontWeight: 'bold', fontFamily: FONTS.family }}>{title}</span>, description: <span style={{ color: themeMode === 'dark' ? '#cbd5e1' : '#475569', fontFamily: FONTS.family }}>{desc}</span>, style: { background: themeMode === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.95)', border: `1px solid ${type === 'success' ? 'rgba(74, 222, 128, 0.5)' : 'rgba(248, 113, 113, 0.5)'}`, borderRadius: '12px', backdropFilter: 'blur(10px)', boxShadow: `0 0 20px ${type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(248, 113, 113, 0.2)'}` }, closeIcon: null, placement: 'bottomRight' });
    };

    // GỌI API LẤY LẠI VIDEO KHI BẤM NÚT REFRESH TẠI INVENTORY TAB
    const fetchVideosFromApi = async () => {
        try {
            messageApi.loading({ content: 'Đang tải dữ liệu...', key: 'fetch' });
            // const res = await axiosClient.get('/videos');
            // setVideos(res.data);
            messageApi.success({ content: 'Tải hoàn tất', key: 'fetch' });
        } catch {
            messageApi.error({ content: 'Lỗi tải dữ liệu', key: 'fetch' });
        }
    };

    const handleTabChange = (tabId: string) => {
        if (tabId === activeTab) return;
        if (!triggerFreeze()) return;
        setActiveTab(tabId);
        if (tabId === 'inventory') fetchVideosFromApi();
    };

    const handleLogoutAction = () => { if (!triggerFreeze()) return; logout(); messageApi.success(t('logout')); };
    const changeLanguage = (val: 'en' | 'vi') => { setLanguage(val); i18n.changeLanguage(val); };

    const handleDeleteVideo = async (id: number | string) => {
        if (!triggerFreeze()) return;
        try {
            // await axiosClient.delete(`/videos/${id}`);
            setVideos(prev => prev.filter(v => v.id !== id));
            showToast('success', "Moved to Trash", "Video has been removed.");
        } catch {
            showToast('error', "Lỗi xóa video");
        }
    };

    const handleDeleteReport = (id: string) => {
        if (!triggerFreeze()) return;
        modal.confirm({
            title: t('delete_confirm_title'), content: t('delete_confirm_desc'), okText: t('btn_delete'), okType: 'danger', cancelText: t('btn_cancel'),
            onOk: async () => {
                // await axiosClient.delete(`/reports/${id}`);
                setReports(prev => prev.filter(r => r.id !== id));
                showToast('success', "Report Deleted", "Log purged.");
            }
        });
    };

    const handleCreateReport = () => {
        if (!triggerFreeze()) return;
        // Logic gọi POST /reports sẽ nằm ở đây
        showToast('success', "Report Generated", "Export successful.");
    };

    const handleFeedback = (isCorrect: boolean) => {
        if (!selectedVideo) return;
        // Logic POST /ml/feedback
        showToast('success', t('msg_feedback'), isCorrect ? t('msg_feedback_correct') : t('msg_feedback_incorrect'));
        setSelectedVideo(null);
    };

    const handleOpenReport = (report: ReportItem) => setSelectedReport(report);

    const toggleUserStatus = async (userId: string) => {
        try {
            // await axiosClient.patch(`/admin/users/${userId}/status`);
            setSystemUsers(prev => prev.map(u => {
                if (u.id === userId) {
                    const newStatus = u.status === 'active' ? 'blocked' : 'active';
                    showToast('success', t('msg_status_updated'), newStatus === 'blocked' ? t('msg_account_blocked', { name: u.name }) : t('msg_account_unblocked', { name: u.name }));
                    return { ...u, status: newStatus };
                }
                return u;
            }));
        } catch {
            showToast('error', "Không thể cập nhật trạng thái");
        }
    };

    const changeUserRole = async (userId: string, newRole: 'admin' | 'user') => {
        try {
            // await axiosClient.patch(`/admin/users/${userId}/role`, { role: newRole });
            setSystemUsers(prev => prev.map(u => {
                if (u.id === userId) {
                    showToast('success', t('msg_role_updated'), t('msg_role_granted', { role: newRole.toUpperCase(), name: u.name }));
                    return { ...u, role: newRole };
                }
                return u;
            }));
        } catch {
            showToast('error', "Không thể cấp quyền");
        }
    };

    const userMenuProps: MenuProps = { items: [{ key: 'profile', label: t('nav_profile'), icon: <UserOutlined />, onClick: () => handleTabChange('settings') }, { type: 'divider' }, { key: 'logout', label: t('logout'), icon: <LogoutOutlined />, danger: true, onClick: handleLogoutAction }] };
    const userRoleDisplay = role === 'admin' ? t('role_admin', 'Administrator') : t('role_user', 'User');

    const adminMenu: NavItemProps[] = [
        { id: 'overview', icon: <CloudUploadOutlined />, label: t('nav_overview'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'users', icon: <TeamOutlined />, label: t('nav_users'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'inventory', icon: <DatabaseOutlined />, label: t('nav_global_video'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'ml_review', icon: <ExperimentOutlined />, label: t('nav_ml_review'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'reports', icon: <FileTextOutlined />, label: t('nav_moderation'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
    ];

    const userMenu: NavItemProps[] = [
        { id: 'workspace', icon: <CloudUploadOutlined />, label: t('nav_workspace'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'inventory', icon: <DatabaseOutlined />, label: t('nav_inventory'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
        { id: 'reports', icon: <FileTextOutlined />, label: t('nav_reports'), activeTab, onClick: handleTabChange, themeStyles: currentTheme },
    ];

    const menuItems = role === 'admin' ? adminMenu : userMenu;
    if (!isLoggedIn) return null;

    return (
        <ConfigProvider theme={{ algorithm: themeMode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm, token: { colorPrimary: COLORS.primary, fontFamily: FONTS.family } }}>
            {contextHolderMessage}{contextHolderModal}{contextHolderNotification}
            <ScrollbarStyles themeMode={themeMode} primaryColor={COLORS.primary} />

            <motion.div variants={containerVariants} initial="hidden" animate="visible" exit="exit" style={{ width: '100%', height: '100%' }}>
                <Layout style={{ minHeight: '100vh', background: COLORS.background, fontFamily: FONTS.family, transition: 'all 0.3s ease' }}>
                    <motion.header variants={itemVariants} style={{ position: 'fixed', zIndex: 100, width: '100%', height: '70px', background: themeMode === 'dark' ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderBottom: `1px solid ${COLORS.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: `0 ${SPACING.xl}`, transition: 'all 0.3s ease' }}>
                        <div onClick={onExit} style={{ flex: 1, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: SPACING.sm, cursor: 'pointer' }}><div style={{ width: 32, height: 32, borderRadius: 8, background: COLORS.primaryGradient, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}><SafetyCertificateOutlined style={{ fontSize: '18px' }} /></div><Text strong style={{ color: COLORS.text.main, fontSize: '20px' }}>{t('app_name')}</Text></div>
                        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', height: '100%', gap: SPACING.lg }}>{menuItems.map((item) => (<NavItem key={item.id} {...item} />))}</div>
                        <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: SPACING.md }}>
                            <Select defaultValue={language} onChange={changeLanguage} variant="borderless" suffixIcon={<GlobalOutlined style={{ color: COLORS.text.muted }} />} style={{ width: 70, color: COLORS.text.main }}><Option value="vi">VN</Option><Option value="en">EN</Option></Select>
                            <Switch checkedChildren="🌙" unCheckedChildren="☀️" checked={themeMode === 'dark'} onChange={toggleTheme} style={{ background: themeMode === 'dark' ? COLORS.primary : undefined }} />
                            <div style={{ width: '1px', height: '24px', backgroundColor: COLORS.border, margin: '0 8px' }} />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><div style={{ textAlign: 'right' }}><Text strong style={{ color: COLORS.text.main, display: 'block', fontSize: '13px' }}>{userRoleDisplay}</Text><Text style={{ color: COLORS.status.success, fontSize: '11px' }}>● {t('status_online')}</Text></div><Dropdown menu={userMenuProps} placement="bottomRight" trigger={['click']}><Avatar style={{ backgroundColor: COLORS.primaryGradient, cursor: 'pointer', border: `2px solid ${COLORS.surface}` }} icon={<UserOutlined />} size="large" src={role === 'admin' ? "https://api.dicebear.com/7.x/avataaars/svg?seed=Admin" : "https://api.dicebear.com/7.x/avataaars/svg?seed=User"} /></Dropdown></div>
                        </div>
                    </motion.header>

                    <Content className="custom-scroll" style={{ marginTop: '70px', padding: SPACING.xxl, height: 'calc(100vh - 70px)', overflowY: 'auto' }}>
                        <motion.div variants={itemVariants}>
                            <AnimatePresence mode='wait'>
                                <motion.div key={activeTab} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>

                                    {activeTab === 'overview' && role === 'admin' && (
                                        <OverviewTab themeStyles={currentTheme} activityData={activityData} pieData={pieData} />
                                    )}

                                    {activeTab === 'workspace' && role === 'user' && (
                                        <WorkspaceTab themeStyles={currentTheme} showToast={showToast} messageApi={messageApi} activityData={activityData} pieData={pieData} />
                                    )}

                                    {activeTab === 'inventory' && (
                                        <InventoryTab themeStyles={currentTheme} themeMode={themeMode} role={role as 'admin' | 'user'} systemUsers={systemUsers} videos={videos} fetchVideosFromApi={fetchVideosFromApi} handleDeleteVideo={handleDeleteVideo} setSelectedVideo={setSelectedVideo} />
                                    )}

                                    {activeTab === 'reports' && (
                                        <ReportsTab themeStyles={currentTheme} role={role as 'admin' | 'user'} reports={reports} handleCreateReport={handleCreateReport} handleOpenReport={handleOpenReport} handleDeleteReport={handleDeleteReport} />
                                    )}

                                    {activeTab === 'settings' && (
                                        <ProfileTab
                                            themeStyles={currentTheme}
                                            themeMode={themeMode}
                                            role={role as 'admin' | 'user'}
                                            showToast={showToast}
                                        />
                                    )}

                                    {activeTab === 'users' && role === 'admin' && (
                                        <UsersTab themeStyles={currentTheme} themeMode={themeMode} systemUsers={systemUsers} showToast={showToast} toggleUserStatus={toggleUserStatus} changeUserRole={changeUserRole} />
                                    )}

                                    {activeTab === 'ml_review' && role === 'admin' && (
                                        <MLReviewTab
                                            themeStyles={currentTheme}
                                            themeMode={themeMode}
                                            mlEvents={mlEvents}
                                            fetchMlEvents={() => { }}
                                            showToast={showToast}
                                        />
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </motion.div>
                    </Content>
                </Layout>

                <VideoDetailModal selectedVideo={selectedVideo} setSelectedVideo={setSelectedVideo} role={role as 'admin' | 'user'} themeStyles={currentTheme} handleFeedback={handleFeedback} />
                <ReportChatModal
                    isOpen={!!selectedReport}
                    report={selectedReport}
                    onClose={() => setSelectedReport(null)}
                    role={role as 'admin' | 'user'}
                    themeStyles={currentTheme}
                />
            </motion.div>
        </ConfigProvider>
    );
};