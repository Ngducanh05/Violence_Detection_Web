import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../store/store';
import { getTheme } from '../../theme/theme';

export interface PieChartData {
    name: string;
    value: number;
    color: string;
}

interface ViolencePieChartProps {
    data: PieChartData[];
}

export const ViolencePieChart: React.FC<ViolencePieChartProps> = ({ data }) => {
    const { themeMode } = useAppStore();
    const { COLORS } = getTheme(themeMode);

    if (!data || data.length === 0) {
        return (
            <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLORS.text.muted }}>
                Đang chờ dữ liệu tỷ lệ...
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke={COLORS.surface} strokeWidth={2} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{ backgroundColor: COLORS.surface, borderColor: COLORS.border, borderRadius: '12px' }}
                        itemStyle={{ color: COLORS.text.main }}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
};