import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../store/store';
import { getTheme } from '../../theme/theme';

// 1. Định nghĩa khuôn mẫu dữ liệu bắt buộc
export interface ActivityData {
    name: string;
    safe: number;
    violence: number;
}

// 2. Ép Component phải nhận Props từ bên ngoài
interface ActivityChartProps {
    data: ActivityData[];
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ data }) => {
    const { themeMode } = useAppStore();
    const { COLORS } = getTheme(themeMode);

    // 3. Fallback an toàn: Tránh lỗi trắng trang nếu API chưa trả về dữ liệu
    if (!data || data.length === 0) {
        return (
            <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLORS.text.muted }}>
                Đang chờ dữ liệu thống kê...
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorViolence" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.status.danger} stopOpacity={0.8} />
                            <stop offset="95%" stopColor={COLORS.status.danger} stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorSafe" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.status.success} stopOpacity={0.8} />
                            <stop offset="95%" stopColor={COLORS.status.success} stopOpacity={0} />
                        </linearGradient>
                    </defs>

                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} vertical={false} />
                    <XAxis dataKey="name" stroke={COLORS.text.muted} tick={{ fill: COLORS.text.muted }} />
                    <YAxis stroke={COLORS.text.muted} tick={{ fill: COLORS.text.muted }} />

                    <Tooltip
                        contentStyle={{ backgroundColor: COLORS.surface, borderColor: COLORS.border, borderRadius: '12px' }}
                        itemStyle={{ color: COLORS.text.main }}
                    />

                    <Area type="monotone" dataKey="safe" stroke={COLORS.status.success} fillOpacity={1} fill="url(#colorSafe)" name="An toàn" />
                    <Area type="monotone" dataKey="violence" stroke={COLORS.status.danger} fillOpacity={1} fill="url(#colorViolence)" name="Cảnh báo" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};