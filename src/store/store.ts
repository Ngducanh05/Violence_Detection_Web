import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// 1. Cập nhật Interface AppState
interface AppState {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    themeMode: 'light' | 'dark';
    toggleTheme: () => void;
    language: 'vi' | 'en';
    setLanguage: (lang: 'vi' | 'en') => void;

    // --- THÊM PHÂN QUYỀN ---
    isLoggedIn: boolean;
    role: 'guest' | 'user' | 'admin';
    login: (role: 'user' | 'admin') => void; // Hàm login giờ cần biết ai đang đăng nhập
    logout: () => void;
    // -----------------------

    currentPage: 'intro' | 'dashboard' | 'auth';
    previousPage: 'intro' | 'dashboard';
    navigateTo: (page: 'intro' | 'dashboard' | 'auth') => void;
    goBack: () => void;

    isSystemFrozen: boolean;
    triggerFreeze: () => boolean;
}

export const useAppStore = create<AppState>()(
    persist(
        (set, get) => ({
            activeTab: 'overview',
            setActiveTab: (tab) => set({ activeTab: tab }),

            themeMode: 'light',
            toggleTheme: () => set((state) => ({ themeMode: state.themeMode === 'light' ? 'dark' : 'light' })),

            language: 'vi',
            setLanguage: (lang) => set({ language: lang }),

            // 2. Cập nhật State mặc định và Hàm chức năng
            isLoggedIn: false,
            role: 'guest', // Mặc định là guest

            // Khi login, gán isLoggedIn = true VÀ lưu lại role
            login: (userRole) => set({ isLoggedIn: true, role: userRole }),

            // Khi logout, trả về trạng thái guest
            logout: () => set({ isLoggedIn: false, role: 'guest', activeTab: 'overview' }),

            currentPage: 'intro',
            previousPage: 'intro',

            navigateTo: (page) => {
                const current = get().currentPage;
                if (page === 'auth' && current !== 'auth') {
                    set({ previousPage: current as 'intro' | 'dashboard', currentPage: page });
                } else {
                    set({ currentPage: page });
                }
            },

            goBack: () => {
                const prev = get().previousPage;
                set({ currentPage: prev });
            },

            isSystemFrozen: false,
            triggerFreeze: () => {
                if (get().isSystemFrozen) return false;
                set({ isSystemFrozen: true });
                setTimeout(() => { set({ isSystemFrozen: false }); }, 500);
                return true;
            }
        }),
        {
            name: 'vda-storage',
            storage: createJSONStorage(() => localStorage),
            // 3. THÊM 'role' VÀO PARTIALIZE ĐỂ LƯU VÀO Ổ CỨNG (GIỮ ĐĂNG NHẬP KHI F5)
            partialize: (state) => ({
                isLoggedIn: state.isLoggedIn,
                role: state.role,
                themeMode: state.themeMode,
                language: state.language
            }),
        }
    )
);