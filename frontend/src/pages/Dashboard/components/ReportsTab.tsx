import React, { useState } from 'react';
import { Typography, Space, Select, Button, Card, Avatar, Tag } from 'antd';
import { FileTextOutlined, EyeOutlined, DeleteOutlined, InboxOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// Import Type từ Dashboard gốc
import { ReportItem } from '../Dashboard';
import { ThemeType } from '../../../theme/theme';

const { Title, Text } = Typography;

interface ReportsTabProps {
    themeStyles: ThemeType;
    role: 'admin' | 'user';
    reports: ReportItem[];
    handleCreateReport: () => void;
    handleOpenReport: (report: ReportItem) => void;
    handleDeleteReport: (id: string) => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
    themeStyles, role, reports, handleCreateReport, handleOpenReport, handleDeleteReport
}) => {
    const { t } = useTranslation();
    const { COLORS, SPACING, SHADOWS } = themeStyles;

    // Chuyển State bộ lọc từ Dashboard sang đây
    const [reportFilter, setReportFilter] = useState<'all' | 'day' | 'week' | 'month' | 'year'>('all');

    // Logic lọc báo cáo theo thời gian
    const getFilteredReports = () => {
        if (reportFilter === 'all') return reports;

        const now = new Date();
        return reports.filter(r => {
            const [day, month, year] = r.date.split('/');
            const rDate = new Date(Number(year), Number(month) - 1, Number(day));

            const diffTime = Math.abs(now.getTime() - rDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            switch (reportFilter) {
                case 'day':
                    return rDate.getDate() === now.getDate() && rDate.getMonth() === now.getMonth() && rDate.getFullYear() === now.getFullYear();
                case 'week':
                    return diffDays <= 7;
                case 'month':
                    return rDate.getMonth() === now.getMonth() && rDate.getFullYear() === now.getFullYear();
                case 'year':
                    return rDate.getFullYear() === now.getFullYear();
                default:
                    return true;
            }
        });
    };

    return (
        <div>
            {/* HEADER: Tiêu đề + Bộ lọc + Nút bấm */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.lg }}>
                <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>
                    {role === 'admin' ? t('nav_moderation') : t('nav_reports')}
                </Title>
                <Space size="middle">
                    <Select
                        value={reportFilter}
                        onChange={setReportFilter}
                        style={{ width: 140 }}
                        variant="filled"
                        options={[
                            { value: 'all', label: t('filter_all', 'Tất cả') },
                            { value: 'day', label: t('filter_day', 'Hôm nay') },
                            { value: 'week', label: t('filter_week', '7 ngày qua') },
                            { value: 'month', label: t('filter_month', 'Tháng này') },
                            { value: 'year', label: t('filter_year', 'Năm nay') },
                        ]}
                    />
                    <Button type="primary" icon={<FileTextOutlined />} style={{ background: COLORS.primaryGradient, border: 'none' }} onClick={handleCreateReport}>
                        {t('btn_create_report')}
                    </Button>
                </Space>
            </div>

            {/* DANH SÁCH BÁO CÁO CÓ HIỆU ỨNG ANIMATION KHI LỌC */}
            <Card variant="borderless" style={{ borderRadius: '16px', boxShadow: SHADOWS.card, background: COLORS.surface }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <AnimatePresence mode="popLayout">
                        {getFilteredReports().map((item, index) => (
                            <motion.div
                                key={item.id}
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                                transition={{ duration: 0.3, delay: index * 0.05 }}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: index !== getFilteredReports().length - 1 ? `1px solid ${COLORS.border}` : 'none' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, cursor: 'pointer' }} onClick={() => handleOpenReport(item)}>
                                    <Avatar shape="square" size="large" style={{ backgroundColor: item.result === 'VIOLENCE FOUND' ? '#ff4d4f' : '#10b981', color: '#fff' }}>
                                        {item.result === 'VIOLENCE FOUND' ? '!' : '✓'}
                                    </Avatar>
                                    <div>
                                        <Text strong style={{ color: COLORS.text.main, display: 'block', fontSize: '15px' }}>{item.title}</Text>
                                        <div style={{ color: COLORS.text.muted, fontSize: '13px', marginTop: '4px' }}>
                                            ID: {item.id} | Date: {item.date} | <Tag color={item.result === 'VIOLENCE FOUND' ? 'red' : 'green'} style={{ marginLeft: 8, fontWeight: 600 }}>{item.result}</Tag>
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <Button type="text" icon={<EyeOutlined />} onClick={() => handleOpenReport(item)}>{t('btn_view')}</Button>
                                    <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDeleteReport(item.id)}>{t('btn_delete')}</Button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>

                    {getFilteredReports().length === 0 && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', padding: '40px', color: COLORS.text.muted }}>
                            <InboxOutlined style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5, display: 'block' }} />
                            {t('empty_reports')}
                        </motion.div>
                    )}
                </div>
            </Card>
        </div>
    );
};