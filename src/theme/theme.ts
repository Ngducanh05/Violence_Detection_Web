// src/theme.ts

// 1. ĐỊNH NGHĨA TYPE CHO THEME (Khuôn mẫu chuẩn)
export interface ThemeType {
    COLORS: {
        background: string;
        surface: string;
        primary: string;
        primaryGradient: string;
        text: {
            main: string;
            muted: string;
            body: string;
        };
        status: {
            danger: string;
            success: string;
        };
        border: string;
    };
    SPACING: {
        xs: string;
        sm: string;
        md: string;
        lg: string;
        xl: string;
        xxl: string;
    };
    SHADOWS: {
        card: string;
        hover: string;
        glow: string;
    };
    FONTS: {
        family: string;
    };
}

// 2. BẢNG MÀU GỐC
const PALETTE = {
    light: {
        bg: '#f8fafc',
        surface: '#ffffff',
        textMain: '#0f172a',
        textMuted: '#64748b',
        border: '#e2e8f0',
        shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
    },
    dark: {
        bg: '#0f172a',
        surface: '#1e293b',
        textMain: '#f1f5f9',
        textMuted: '#94a3b8',
        border: '#334155',
        shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)',
    }
};

// 3. HÀM LẤY THEME (Trả về đúng kiểu ThemeType)
export const getTheme = (mode: 'light' | 'dark'): ThemeType => {
    const colors = PALETTE[mode];

    return {
        COLORS: {
            background: colors.bg,
            surface: colors.surface,
            primary: '#fd7c5c',
            primaryGradient: 'linear-gradient(135deg, #fd7c5c 0%, #6d58b5 100%)',
            text: {
                main: colors.textMain,
                muted: colors.textMuted,
                body: colors.textMuted,
            },
            status: {
                danger: '#ef4444',
                success: '#10b981',
            },
            border: colors.border,
        },
        SPACING: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px', xxl: '48px' },
        SHADOWS: {
            card: colors.shadow,
            hover: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', // Đã định nghĩa rõ ràng
            glow: '0 0 20px rgba(253, 124, 92, 0.4)',
        },
        FONTS: { family: "'Inter', sans-serif" }
    };
};