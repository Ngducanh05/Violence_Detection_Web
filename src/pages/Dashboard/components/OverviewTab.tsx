// FILE: src/pages/Dashboard/components/OverviewTab.tsx
import React from 'react';
import { Typography, Row, Col, Card } from 'antd';
import { useTranslation } from 'react-i18next';

import { ActivityChart, ActivityData } from '../../../components/charts/ActivityChart';
import { ViolencePieChart, PieChartData } from '../../../components/charts/ViolencePieChart';
import { ThemeType } from '../../../theme/theme';

const { Title, Text } = Typography;

// Ép kiểu bắt buộc phải có dữ liệu truyền vào từ Dashboard
interface OverviewTabProps {
    themeStyles: ThemeType;
    activityData: ActivityData[];
    pieData: PieChartData[];
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ themeStyles, activityData, pieData }) => {
    const { t } = useTranslation();
    const { COLORS, SPACING, SHADOWS } = themeStyles;

    return (
        <div>
            {/* Header của Tab */}
            <div style={{ marginBottom: SPACING.lg }}>
                <Title level={2} style={{ color: COLORS.text.main, margin: 0 }}>
                    {t('sys_overview_title')}
                </Title>
                <Text style={{ color: COLORS.text.muted }}>
                    {t('sys_overview_desc')}
                </Text>
            </div>

            {/* Khu vực chứa Biểu đồ ĐÃ ĐƯỢC BƠM DỮ LIỆU (activityData, pieData) */}
            <Row gutter={[24, 24]} style={{ marginBottom: SPACING.xl }}>
                <Col xs={24} lg={16}>
                    <Card title={<span style={{ color: COLORS.text.main }}>{t('chart_trend')}</span>} variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
                        <div style={{ height: '300px', width: '100%' }}>
                            <ActivityChart data={activityData} />
                        </div>
                    </Card>
                </Col>
                <Col xs={24} lg={8}>
                    <Card title={<span style={{ color: COLORS.text.main }}>{t('chart_ratio')}</span>} variant="borderless" style={{ borderRadius: '16px', background: COLORS.surface, boxShadow: SHADOWS.card }}>
                        <div style={{ height: '300px', width: '100%' }}>
                            <ViolencePieChart data={pieData} />
                        </div>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};