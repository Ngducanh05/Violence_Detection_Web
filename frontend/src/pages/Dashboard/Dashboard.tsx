import React, { useEffect, useRef, useState } from 'react';
import { Layout, Card, Button, Typography, Tag, message, Avatar, Modal, Switch, Select, ConfigProvider, theme, notification, Dropdown, MenuProps } from 'antd';
import {
  CloudUploadOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  UserOutlined,
  LogoutOutlined,
  DeleteOutlined,
  SafetyCertificateOutlined,
  CheckCircleFilled,
  ExclamationCircleFilled,
  GlobalOutlined,
  TeamOutlined,
  ExperimentOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { useAppStore } from '../../store/store';
import { getTheme, type ThemeType } from '../../theme/theme';
import { OverviewTab } from './components/OverviewTab';
import { WorkspaceTab } from './components/WorkspaceTab';
import { InventoryTab } from './components/InventoryTab';
import { UsersTab } from './components/UsersTab';
import { ReportsTab } from './components/ReportsTab';
import { MLReviewTab } from './components/MLReviewTab';
import { VideoDetailModal } from './modals/VideoDetailModal';
import { ReportChatModal } from './modals/ReportChatModal';
import { CreateReportModal } from './modals/CreateReportModal';
import { ActivityData } from '../../components/charts/ActivityChart';
import { PieChartData } from '../../components/charts/ViolencePieChart';
import { ProfileTab } from './components/ProfileTab';
import { adminApi, mapUserToSystemUser } from '../../services/admin.service';
import { analysisApi, mapPendingEvent } from '../../services/analysis.service';
import { feedbackApi } from '../../services/feedback.service';
import { reportApi, mapReportToItem } from '../../services/report.service';
import { videoApi, mapVideoToAnalyzedVideo } from '../../services/video.service';

export type { AnalyzedVideo, ReportItem, MLEvent, SystemUser } from '../../types/database';
import type { AnalyzedVideo, ReportItem, MLEvent, SystemUser, Video } from '../../types/database';

const { Content } = Layout;
const { Text } = Typography;
const { Option } = Select;

const containerVariants: Variants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } }, exit: { opacity: 0, y: 20, transition: { duration: 0.2 } } };
const itemVariants: Variants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100, damping: 15 } } };

interface DashboardProps {
  onExit: () => void;
  onOpenAuth: () => void;
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  id: string;
  activeTab: string;
  onClick: (id: string) => void;
  themeStyles: ThemeType;
}

const ScrollbarStyles = ({ themeMode, primaryColor }: { themeMode: 'light' | 'dark'; primaryColor: string }) => (
  <style>{`.custom-scroll::-webkit-scrollbar { width: 8px; height: 8px; } .custom-scroll::-webkit-scrollbar-track { background: transparent; margin: 4px 0; } .custom-scroll::-webkit-scrollbar-thumb { background: ${themeMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'}; border-radius: 4px; } .custom-scroll::-webkit-scrollbar-thumb:hover { background: ${primaryColor}; }`}</style>
);

const NavItem: React.FC<NavItemProps> = ({ icon, label, id, activeTab, onClick, themeStyles }) => {
  const isActive = activeTab === id;
  const { COLORS, SPACING } = themeStyles;
  return (
    <motion.div onClick={() => onClick(id)} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', padding: `0 ${SPACING.md}`, height: '100%', position: 'relative', color: isActive ? COLORS.primary : COLORS.text.muted, fontWeight: isActive ? 600 : 500 }} initial="rest" whileHover="hover">
      <motion.div variants={{ rest: { scale: 1 }, hover: { scale: 1.1 } }} style={{ fontSize: '20px', marginRight: SPACING.sm }}>{icon}</motion.div>
      <motion.div variants={{ rest: { width: 0, opacity: 0, x: -5 }, hover: { width: 'auto', opacity: 1, x: 0 } }} style={{ whiteSpace: 'nowrap', fontSize: '14px', overflow: 'hidden' }}>{label}</motion.div>
      {isActive && <motion.div layoutId="underline" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: COLORS.primaryGradient }} />}
    </motion.div>
  );
};

export const TimelineBar = ({ timeline, colors, height = '6px' }: { timeline: ('safe' | 'violence')[]; colors: ThemeType['COLORS']; height?: string }) => (
  <div style={{ display: 'flex', height, width: '100%', marginTop: '8px', borderRadius: '4px', overflow: 'hidden', gap: '2px' }}>{timeline.map((status, index) => <div key={index} style={{ flex: 1, background: status === 'violence' ? colors.status.danger : colors.status.success, opacity: 0.8 }} title={`Segment ${index + 1}: ${status.toUpperCase()}`} />)}</div>
);

export const HistoryCard: React.FC<{ data: AnalyzedVideo; onDelete: (id: string | number) => void; onView: (data: AnalyzedVideo) => void; themeStyles: ThemeType }> = ({ data, onDelete, onView, themeStyles }) => {
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { COLORS, SPACING, SHADOWS } = themeStyles;

  // 🔥 1. BỌC THÉP URL ẢNH THUMBNAIL (Đổi link dự phòng chống lỗi mạng)
  const safeThumb = data.thumb && data.thumb.trim() !== "" 
    ? data.thumb 
    : "https://placehold.co/600x400/1e293b/ffffff?text=Video+Preview";

  // 🔥 2. KIỂM TRA XEM CÓ VIDEO HAY KHÔNG
  const hasVideo = data.videoUrl && data.videoUrl.trim() !== "";

  useEffect(() => {
    if (isHovered && videoRef.current && hasVideo) {
        videoRef.current.play().catch(() => undefined);
    } else if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isHovered, hasVideo]);

  if (data.isDeleted) return null;

  return (
    <Card hoverable onClick={() => onView(data)} style={{ borderRadius: '16px', overflow: 'hidden', border: `1px solid ${COLORS.border}`, boxShadow: isHovered ? SHADOWS.hover : SHADOWS.card, background: COLORS.surface, transition: 'all 0.3s ease' }} styles={{ body: { padding: SPACING.md } }} cover={
        <div style={{ position: 'relative', height: 160, overflow: 'hidden', background: '#000', borderBottom: `1px solid ${COLORS.border}` }} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
            
            {/* RENDER ẢNH AN TOÀN */}
            <img src={safeThumb} alt={data.fileName} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: (isHovered && hasVideo) ? 0 : 1, transition: 'opacity 0.3s' }} />
            
            {/* 🔥 3. CHỈ RENDER THẺ VIDEO NẾU THỰC SỰ CÓ LINK */}
            {hasVideo && (
                <video ref={videoRef} src={data.videoUrl} muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: isHovered ? 1 : 0, transition: 'opacity 0.3s', position: 'absolute', top: 0, left: 0 }} />
            )}
            
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: isHovered ? 1 : 0, transition: 'opacity 0.3s', pointerEvents: 'none' }}>
                <PlayCircleOutlined style={{ fontSize: 40, color: 'rgba(255,255,255,0.8)' }} />
            </div>
            <Tag color={data.status === 'violence' ? 'error' : data.status === 'processing' ? 'processing' : 'success'} style={{ position: 'absolute', top: 10, right: 10, borderRadius: '6px', border: 'none', fontWeight: 600 }}>{data.status === 'violence' ? `DETECTED ${data.violenceScore}%` : data.status === 'processing' ? 'PROCESSING' : 'SAFE'}</Tag>
            <Button type="text" danger icon={<DeleteOutlined />} onClick={(e) => { e.stopPropagation(); onDelete(data.id); }} style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(255,255,255,0.9)', borderRadius: '50%' }} />
        </div>
    }>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ flex: 1 }}><Text strong style={{ color: COLORS.text.main, fontSize: '15px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{data.fileName}</Text><Text style={{ color: COLORS.text.muted, fontSize: '12px' }}>{new Date(data.timestamp).toLocaleString()}</Text></div>{data.status === 'violence' ? <ExclamationCircleFilled style={{ color: COLORS.status.danger, fontSize: 18 }} /> : <CheckCircleFilled style={{ color: data.status === 'processing' ? COLORS.primary : COLORS.status.success, fontSize: 18 }} />}</div>
      
      {/* RENDER TIMELINE NẾU CÓ DỮ LIỆU */}
      {data.timeline && data.timeline.length > 0 && <TimelineBar timeline={data.timeline} colors={COLORS} />}
    </Card>
  );
};

const buildActivityData = (videos: AnalyzedVideo[]): ActivityData[] => {
  const buckets = new Map<string, { safe: number; violence: number }>();
  videos.forEach((video) => {
    const date = new Date(video.timestamp);
    const key = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
    const existing = buckets.get(key) || { safe: 0, violence: 0 };
    if (video.status === 'violence') existing.violence += 1;
    else existing.safe += 1;
    buckets.set(key, existing);
  });
  return Array.from(buckets.entries()).slice(-7).map(([name, values]) => ({ name, ...values }));
};

const buildPieData = (videos: AnalyzedVideo[], currentTheme: ThemeType): PieChartData[] => {
  const safe = videos.filter((video) => video.status === 'safe').length;
  const violence = videos.filter((video) => video.status === 'violence').length;
  const processing = videos.filter((video) => video.status === 'processing').length;
  return [
    { name: 'Safe', value: safe, color: currentTheme.COLORS.status.success },
    { name: 'Violence', value: violence, color: currentTheme.COLORS.status.danger },
    { name: 'Processing', value: processing, color: currentTheme.COLORS.primary },
  ].filter((item) => item.value > 0);
};

export const Dashboard: React.FC<DashboardProps> = ({ onExit }) => {
  const { activeTab, setActiveTab, themeMode, toggleTheme, language, setLanguage, isLoggedIn, role, logout, triggerFreeze, navigateTo } = useAppStore();
  const { t, i18n } = useTranslation();
  const currentTheme = getTheme(themeMode);
  const { COLORS, SPACING, FONTS } = currentTheme;

  const [messageApi, contextHolderMessage] = message.useMessage();
  const [modal, contextHolderModal] = Modal.useModal();
  const [notificationApi, contextHolderNotification] = notification.useNotification();

  const [videos, setVideos] = useState<AnalyzedVideo[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [mlEvents, setMlEvents] = useState<MLEvent[]>([]);
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [activityData, setActivityData] = useState<ActivityData[]>([]);
  const [pieData, setPieData] = useState<PieChartData[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<AnalyzedVideo | null>(null);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [isCreateReportOpen, setIsCreateReportOpen] = useState(false);

  const showToast = (type: 'success' | 'error', title: string, desc?: string) => {
    notificationApi.open({ message: <span style={{ color: type === 'success' ? '#4ade80' : '#f87171', fontWeight: 'bold', fontFamily: FONTS.family }}>{title}</span>, description: <span style={{ color: themeMode === 'dark' ? '#cbd5e1' : '#475569', fontFamily: FONTS.family }}>{desc}</span>, style: { background: themeMode === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.95)', border: `1px solid ${type === 'success' ? 'rgba(74, 222, 128, 0.5)' : 'rgba(248, 113, 113, 0.5)'}`, borderRadius: '12px', backdropFilter: 'blur(10px)' }, closeIcon: null, placement: 'bottomRight' });
  };

  // 🔥 LUỒNG LOAD DATA MỚI: Nhanh, nhẹ, không gây DDoS Server
  // 🔥 TRIỆT CỎ TẬN GỐC TẠI FRONTEND: Vét sạch data từ API Detail
  const loadVideos = async () => {
    const isAdmin = role === 'admin';
    
    // 1. Lấy danh sách thô
    const videoList = isAdmin ? await videoApi.listAdminVideos() : await videoApi.listMyVideos();
    const rawSessions = isAdmin ? await analysisApi.listAdmin() : await analysisApi.listMine();
    
    // 2. GỌI API DETAIL CHO TỪNG SESSION (Bọc try/catch chống sập dây chuyền)
    const detailedSessions = await Promise.all(
      rawSessions.map(async (session) => {
        try {
          // Dùng videoApi.getVideo vì nó trỏ đúng vào GET /api/v1/analysis/{session_id}
          return await videoApi.getVideo(session.id); 
        } catch (e) {
          console.error("Lỗi lấy detail session:", session.id);
          return session; // Nếu lỗi mạng thì xài tạm bản tóm tắt
        }
      })
    );

    // 3. Lọc lấy Session mới nhất cho từng Video
    const latestSessionByVideo = new Map<string, any>();
    detailedSessions.forEach((session) => {
      const existing = latestSessionByVideo.get(session.video_id);
      if (!existing || new Date(session.created_at).getTime() > new Date(existing.created_at).getTime()) {
        latestSessionByVideo.set(session.video_id, session);
      }
    });

    // 4. Map dữ liệu siêu việt (Lúc này session đã chứa CẢ ĐẦY BỤNG EVENTS VÀ MAX_PROB)
    const mapped = videoList.map((video: any) => {
      const session = latestSessionByVideo.get(video.id);
      return mapVideoToAnalyzedVideo(video, session, []);
    });

    // 5. Lọc sạch bọn nhân bản vô tính (trùng ID)
    const uniqueVideos = Array.from(new Map(mapped.map(item => [item.id, item])).values());

    // Cập nhật lên UI
    setVideos(uniqueVideos as AnalyzedVideo[]);
    setActivityData(buildActivityData(uniqueVideos as AnalyzedVideo[]));
    setPieData(buildPieData(uniqueVideos as AnalyzedVideo[], currentTheme));
  };

  const loadReports = async () => {
    const list = role === 'admin' ? await reportApi.listAdmin() : await reportApi.listMine();
    setReports(list.map((item) => mapReportToItem(item)));
  };

  const loadUsers = async () => {
    if (role !== 'admin') return;
    const users = await adminApi.users();
    setSystemUsers(users.map(mapUserToSystemUser));
  };

  const fetchMlEvents = async () => {
    if (role !== 'admin') return;
    const events = await analysisApi.listPendingMlEvents();
    setMlEvents(events.map(mapPendingEvent));
  };

  const fetchDashboardData = async () => {
    if (!isLoggedIn) {
      navigateTo('auth');
      return;
    }

    try {
      await Promise.all([
        loadVideos(),
        loadReports(),
        role === 'admin' ? loadUsers() : Promise.resolve(),
        role === 'admin' ? fetchMlEvents() : Promise.resolve(),
      ]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Không tải được dashboard';
      showToast('error', 'Lỗi tải dữ liệu', msg);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, role]);

  const fetchVideosFromApi = async () => {
    try {
      messageApi.loading({ content: 'Đang tải dữ liệu...', key: 'fetch' });
      await loadVideos();
      messageApi.success({ content: 'Tải hoàn tất', key: 'fetch' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi tải dữ liệu';
      messageApi.error({ content: msg, key: 'fetch' });
    }
  };

  const handleTabChange = (tabId: string) => {
    if (tabId === activeTab) return;
    if (!triggerFreeze()) return;
    setActiveTab(tabId);
    if (tabId === 'inventory') fetchVideosFromApi();
    if (tabId === 'reports') loadReports();
    if (tabId === 'users' && role === 'admin') loadUsers();
    if (tabId === 'ml_review' && role === 'admin') fetchMlEvents();
  };

  const handleLogoutAction = () => { if (!triggerFreeze()) return; logout(); messageApi.success(t('logout')); };
  const changeLanguage = (val: 'en' | 'vi') => { setLanguage(val); i18n.changeLanguage(val); };

  const handleDeleteVideo = async (id: number | string) => {
    if (!triggerFreeze()) return;
    try {
      await videoApi.deleteVideo(String(id));
      setVideos((prev) => prev.filter((v) => v.id !== id));
      showToast('success', 'Đã xóa video', 'Video đã được gỡ khỏi danh sách.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Lỗi xóa video';
      showToast('error', 'Lỗi xóa video', msg);
    }
  };

  const handleDeleteReport = (id: string) => {
    if (!triggerFreeze()) return;
    modal.confirm({
      title: t('delete_confirm_title'),
      content: t('delete_confirm_desc'),
      okText: t('btn_delete'),
      okType: 'danger',
      cancelText: t('btn_cancel'),
      onOk: async () => {
        await reportApi.delete(id);
        await loadReports();
        showToast('success', 'Đã xóa báo cáo', 'Ticket đã được gỡ khỏi hệ thống người dùng.');
      },
    });
  };

  const handleFeedback = async (isCorrect: boolean) => {
    if (!selectedVideo?.sessionId) {
      showToast('error', 'Không thể gửi feedback', 'Video này chưa có session để gắn phản hồi.');
      return;
    }
    try {
      await feedbackApi.submit(selectedVideo.sessionId, isCorrect ? 'excellent' : 'false_positive');
      showToast('success', t('msg_feedback'), isCorrect ? t('msg_feedback_correct') : t('msg_feedback_incorrect'));
      setSelectedVideo(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gửi feedback thất bại';
      showToast('error', 'Gửi feedback thất bại', msg);
    }
  };

  const handleReAnalyze = async (videoId: string) => {
    await analysisApi.start(videoId);
    await fetchVideosFromApi();
    showToast('success', 'Đã xếp hàng phân tích lại', 'Video đã được gửi lại vào pipeline AI.');
  };

  const toggleUserStatus = async (userId: string) => {
    const user = systemUsers.find((item) => item.id === userId);
    if (!user) return;
    const nextStatus = user.status === 'active' ? 'blocked' : 'active';
    try {
      await adminApi.updateUserStatus(userId, nextStatus);
      await loadUsers();
      showToast('success', t('msg_status_updated'), nextStatus === 'blocked' ? t('msg_account_blocked', { name: user.name }) : t('msg_account_unblocked', { name: user.name }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Không thể cập nhật trạng thái';
      showToast('error', 'Không thể cập nhật trạng thái', msg);
    }
  };

  const changeUserRole = async (userId: string, newRole: 'admin' | 'user') => {
    try {
      await adminApi.updateUserRole(userId, newRole);
      await loadUsers();
      const user = systemUsers.find((item) => item.id === userId);
      showToast('success', t('msg_role_updated'), t('msg_role_granted', { role: newRole.toUpperCase(), name: user?.name || userId }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Không thể cấp quyền';
      showToast('error', 'Không thể cấp quyền', msg);
    }
  };

  const handleReviewEvent = async (eventId: string, payload: { decision: 'approved' | 'rejected' | 'overridden'; label_override?: string; note?: string }) => {
    await analysisApi.reviewEvent(eventId, payload);
    await fetchMlEvents();
  };

  const handleCreateSnapshot = async () => {
    await analysisApi.createSnapshot();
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
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', height: '100%', gap: SPACING.lg }}>{menuItems.map((item) => <NavItem key={item.id} {...item} />)}</div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: SPACING.md }}>
              <Select value={language} onChange={changeLanguage} variant="borderless" suffixIcon={<GlobalOutlined style={{ color: COLORS.text.muted }} />} style={{ width: 70, color: COLORS.text.main }}><Option value="vi">VN</Option><Option value="en">EN</Option></Select>
              <Switch checkedChildren="🌙" unCheckedChildren="☀️" checked={themeMode === 'dark'} onChange={toggleTheme} style={{ background: themeMode === 'dark' ? COLORS.primary : undefined }} />
              <div style={{ width: '1px', height: '24px', backgroundColor: COLORS.border, margin: '0 8px' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><div style={{ textAlign: 'right' }}><Text strong style={{ color: COLORS.text.main, display: 'block', fontSize: '13px' }}>{userRoleDisplay}</Text><Text style={{ color: COLORS.status.success, fontSize: '11px' }}>● {t('status_online')}</Text></div><Dropdown menu={userMenuProps} placement="bottomRight" trigger={['click']}><Avatar style={{ backgroundColor: COLORS.primaryGradient, cursor: 'pointer', border: `2px solid ${COLORS.surface}` }} icon={<UserOutlined />} size="large" /></Dropdown></div>
            </div>
          </motion.header>

          <Content className="custom-scroll" style={{ marginTop: '70px', padding: SPACING.xxl, height: 'calc(100vh - 70px)', overflowY: 'auto' }}>
            <motion.div variants={itemVariants}>
              <AnimatePresence mode="wait">
                <motion.div key={activeTab} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>
                  {activeTab === 'overview' && role === 'admin' && <OverviewTab themeStyles={currentTheme} activityData={activityData} pieData={pieData} />}

                  {/* 🔥 TRUYỀN onUploadSuccess XỊN XÒ VÀO ĐÂY */}
                  {activeTab === 'workspace' && role === 'user' && <WorkspaceTab themeStyles={currentTheme} showToast={showToast} messageApi={messageApi} activityData={activityData} pieData={pieData} onUploadSuccess={fetchVideosFromApi} />}

                  {activeTab === 'inventory' && <InventoryTab themeStyles={currentTheme} themeMode={themeMode} role={role as 'admin' | 'user'} systemUsers={systemUsers} videos={videos} fetchVideosFromApi={fetchVideosFromApi} handleDeleteVideo={handleDeleteVideo} setSelectedVideo={setSelectedVideo} />}

                  {activeTab === 'reports' && <ReportsTab themeStyles={currentTheme} role={role as 'admin' | 'user'} reports={reports} handleCreateReport={() => setIsCreateReportOpen(true)} handleOpenReport={setSelectedReport} handleDeleteReport={handleDeleteReport} />}

                  {activeTab === 'settings' && <ProfileTab themeStyles={currentTheme} themeMode={themeMode} role={role as 'admin' | 'user'} showToast={showToast} />}

                  {activeTab === 'users' && role === 'admin' && <UsersTab themeStyles={currentTheme} themeMode={themeMode} systemUsers={systemUsers} showToast={showToast} toggleUserStatus={toggleUserStatus} changeUserRole={changeUserRole} />}

                  {activeTab === 'ml_review' && role === 'admin' && <MLReviewTab themeStyles={currentTheme} themeMode={themeMode} mlEvents={mlEvents} fetchMlEvents={fetchMlEvents} handleCreateSnapshot={handleCreateSnapshot} handleReviewEvent={handleReviewEvent} showToast={showToast} />}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </Content>
        </Layout>

        <VideoDetailModal selectedVideo={selectedVideo} setSelectedVideo={setSelectedVideo} role={role as 'admin' | 'user'} themeStyles={currentTheme} handleFeedback={handleFeedback} handleReAnalyze={handleReAnalyze} />
        <ReportChatModal isOpen={!!selectedReport} report={selectedReport} onClose={() => setSelectedReport(null)} onChanged={loadReports} role={role as 'admin' | 'user'} systemUsers={systemUsers} themeStyles={currentTheme} />
        <CreateReportModal open={isCreateReportOpen} onClose={() => setIsCreateReportOpen(false)} onSuccess={loadReports} themeStyles={currentTheme} />
      </motion.div>
    </ConfigProvider>
  );
};