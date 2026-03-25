import React, { useState } from 'react';
import { Segmented, ConfigProvider } from 'antd';
import { motion, useScroll, useMotionValueEvent } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/store';

export const LanguageFloat = ({ fixed = false }: { fixed?: boolean }) => {
    const { language, setLanguage } = useAppStore();
    const { i18n } = useTranslation();
    const [hidden, setHidden] = useState(false);
    const { scrollY } = useScroll();

    useMotionValueEvent(scrollY, "change", (latest) => {
        if (fixed) return;
        const previous = scrollY.getPrevious() || 0;
        if (latest > previous && latest > 150) {
            setHidden(true);
        } else {
            setHidden(false);
        }
    });

    const handleChange = (val: string) => {
        const langCode = val as 'en' | 'vi';
        setLanguage(langCode);
        i18n.changeLanguage(langCode);
    };

    return (
        <ConfigProvider
            theme={{
                components: {
                    Segmented: {
                        // Tinh chỉnh màu sắc để nút nhìn nổi bật hơn
                        itemSelectedBg: '#000000',
                        itemSelectedColor: '#ffffff',
                        itemColor: '#666',
                        trackBg: 'rgba(255,255,255,0.5)',
                        trackPadding: 4, // Khoảng cách giữa viền và nút chọn
                        borderRadius: 24, // Bo tròn tuyệt đối (hình viên thuốc)
                    }
                }
            }}
        >
            <motion.div
                variants={{
                    visible: { y: 0, opacity: 1 },
                    hidden: { y: -100, opacity: 0 }
                }}
                animate={hidden ? "hidden" : "visible"}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                style={{
                    position: 'fixed',
                    top: 24,
                    right: 24,
                    zIndex: 1000,
                    // Thêm bóng đổ nhẹ để tách biệt khỏi nền
                    filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.15))'
                }}
            >
                <Segmented
                    options={[
                        { label: 'VN', value: 'vi' },
                        { label: 'EN', value: 'en' }
                    ]}
                    value={language}
                    onChange={handleChange}
                    style={{
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255,255,255,0.4)',
                        fontWeight: 700,
                        padding: 4, // Thêm padding cho container
                        borderRadius: 30 // Đảm bảo container cũng bo tròn
                    }}
                />
            </motion.div>
        </ConfigProvider>
    );
};