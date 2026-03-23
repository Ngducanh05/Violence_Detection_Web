import React, { useRef, useState, useCallback } from 'react';
import { motion, useInView } from 'framer-motion';

// 1. LOGIC ANIMATED ITEM
export const AnimatedItem: React.FC<{ children: React.ReactNode; index?: number }> = ({ children, index = 0 }) => {
    const ref = useRef<HTMLDivElement>(null);

    // 👇 SỬA LỖI 1: Đổi 'once: true' thành 'once: false' để hiệu ứng kích hoạt LẠI mỗi khi cuộn lên/xuống
    const inView = useInView(ref, { amount: 0.2, once: false });

    return (
        <motion.div
            ref={ref}
            // Giảm độ nảy (scale 0.9, y 15) để cảm giác nhẹ nhàng và nhanh hơn
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            animate={inView ? { scale: 1, opacity: 1, y: 0 } : { scale: 0.9, opacity: 0, y: 15 }}
            // 👇 XÓA BỎ 'delay' để không còn bị trễ, giảm duration xuống 0.2s cho chớp nhoáng
            transition={{ duration: 0.2 }}
            style={{ height: '100%' }}
        >
            {children}
        </motion.div>
    );
};

// 2. KHUNG CUỘN RIÊNG BIỆT
export const AnimatedListContainer: React.FC<{ children: React.ReactNode; bgColor: string }> = ({ children, bgColor }) => {
    const [topOpacity, setTopOpacity] = useState(0);
    const [bottomOpacity, setBottomOpacity] = useState(1);

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;

        // 👇 SỬA LỖI 2: Giới hạn opacity tối đa là 0.4 (thay vì 1) để bóng mờ chỉ lướt nhẹ nhàng
        setTopOpacity(Math.min(scrollTop / 50, 0.4));
        const bottomDistance = scrollHeight - (scrollTop + clientHeight);
        setBottomOpacity(scrollHeight <= clientHeight ? 0 : Math.min(bottomDistance / 50, 0.4));
    }, []);

    return (
        <div style={{ position: 'relative', height: '500px', width: '100%', overflow: 'hidden' }}>
            <div
                className="custom-scroll"
                onScroll={handleScroll}
                style={{ height: '100%', overflowY: 'auto', padding: '10px 5px', overflowX: 'hidden' }}
            >
                {children}
            </div>

            {/* 👇 SỬA LỖI 2: Giảm chiều cao gradient từ 40px xuống 20px để gọn gàng hơn */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '20px', background: `linear-gradient(to bottom, ${bgColor}, transparent)`, opacity: topOpacity, pointerEvents: 'none', transition: 'opacity 0.3s ease' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '20px', background: `linear-gradient(to top, ${bgColor}, transparent)`, opacity: bottomOpacity, pointerEvents: 'none', transition: 'opacity 0.3s ease' }} />
        </div>
    );
};