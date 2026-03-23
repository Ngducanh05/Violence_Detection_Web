import React from 'react';
import { useAppStore } from '../../store/store';

export const FreezeGuard: React.FC = () => {
    const { isSystemFrozen } = useAppStore();

    // Nếu không freeze thì không render gì cả (để chuột tương tác bình thường)
    if (!isSystemFrozen) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                zIndex: 9999, // Lớp cao nhất đè lên mọi thứ
                cursor: 'default', // Giữ nguyên con trỏ chuột mặc định (không hiện hình cấm)
                background: 'transparent', // Hoàn toàn trong suốt
                // Quan trọng: Chặn mọi sự kiện chuột
                pointerEvents: 'all',
            }}
        >
            {/* Không có nội dung, icon hay text gì ở đây cả */}
        </div>
    );
};