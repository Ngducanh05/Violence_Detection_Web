import { motion } from 'framer-motion';

// 1. Định nghĩa kiểu dữ liệu cho Props của Section
interface SectionProps {
    align?: 'left' | 'right' | 'center'; // Chỉ chấp nhận 3 giá trị này
    children: React.ReactNode;           // Chấp nhận mọi nội dung React con
}

// 2. Sử dụng interface này cho component
const Section: React.FC<SectionProps> = ({ align = 'center', children }) => {
    return (
        <section
            style={{
                height: '100vh',
                width: '100vw',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                // Logic căn lề dựa trên props align
                alignItems: align === 'right' ? 'flex-end' : align === 'left' ? 'flex-start' : 'center',
                padding: '0 10%',
                boxSizing: 'border-box',
            }}
        >
            <div style={{ maxWidth: '40%', minWidth: '300px' }}>
                {children}
            </div>
        </section>
    );
};

// Thêm prop onEnterSystem
export const Overlay = ({ introFinished, onEnterSystem }: { introFinished: boolean, onEnterSystem: () => void }) => {
    if (!introFinished) return null;

    return (
        <div style={{ width: '100%', height: '100%' }}>

            {/* SECTION 1 */}
            <Section align="left">
                <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 1, delay: 0.5 }}
                    viewport={{ once: true }}
                >
                    <h1 style={{
                        fontSize: '4rem', fontWeight: '900', color: 'white', margin: 0, lineHeight: 1
                    }}>
                        VIOLENCE<br />
                        <span style={{ color: '#00d2ff' }}>DETECTION</span>
                    </h1>
                    <p style={{ color: '#aaa', marginTop: '20px', fontSize: '1.2rem' }}>
                        Hệ thống giám sát hành vi thông minh dựa trên trí tuệ nhân tạo.
                    </p>
                </motion.div>
            </Section>

            {/* SECTION 2 */}
            <Section align="right">
                <motion.div
                    initial={{ opacity: 0, x: 50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 1 }}
                >
                    <h2 style={{ fontSize: '3rem', color: 'white', margin: 0 }}>
                        REAL-TIME <span style={{ color: '#ff2200' }}>ANALYSIS</span>
                    </h2>
                    <p style={{ color: '#ccc', marginTop: '20px', lineHeight: '1.6', background: 'rgba(0,0,0,0.5)', padding: '15px', borderRadius: '10px', backdropFilter: 'blur(5px)' }}>
                        Phân tích dữ liệu video theo thời gian thực với độ trễ thấp.
                        Phát hiện các hành vi bạo lực, xô xát ngay lập tức và gửi cảnh báo đến trung tâm an ninh.
                    </p>
                </motion.div>
            </Section>


            {/* SECTION 3 */}
            <Section align="center">
                <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1 }}
                    style={{ textAlign: 'center' }}
                >
                    <h2 style={{ fontSize: '3rem', color: 'white', marginBottom: '20px' }}>
                        SẴN SÀNG TRIỂN KHAI?
                    </h2>
                    <p style={{ color: '#88ccff', marginBottom: '40px' }}>
                        Kết nối camera của bạn với mạng lưới VDA ngay hôm nay.
                    </p>
                    <button
                        onClick={onEnterSystem}
                        style={{
                            padding: '15px 50px',
                            background: 'white',
                            color: 'black',
                            fontSize: '1.2rem',
                            fontWeight: 'bold',
                            border: 'none',
                            borderRadius: '30px',
                            cursor: 'pointer',
                            boxShadow: '0 0 20px rgba(255, 255, 255, 0.5)',
                            transition: 'transform 0.2s'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    >
                        TRUY CẬP HỆ THỐNG
                    </button>
                </motion.div>
            </Section>

        </div>
    );
};