import React, { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Button, Input, Form, Checkbox, ConfigProvider, message, theme } from 'antd';
import type { Rule } from 'antd/es/form';
import { ArrowRightOutlined, GoogleOutlined, GithubOutlined, ArrowLeftOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useAppStore } from '../../store/store';
import SplashCursor from '../../components/animations/SplashCursor';
import { useTranslation } from 'react-i18next';
import { LanguageFloat } from '../../components/common/LanguageFloat';
import axiosClient from '../../api/axiosClient';

interface AuthFormValues { username: string; password?: string; confirm?: string; }

const SocialButton = ({ icon }: { icon: React.ReactNode }) => (
    <div className="social-btn" style={{ width: 50, height: 50, borderRadius: '50%', border: '1px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '20px', transition: 'all 0.3s', color: '#666', zIndex: 20 }}>{icon}</div>
);

export const AuthPage: React.FC = () => {
    const { t } = useTranslation();
    const containerRef = useRef<HTMLDivElement>(null);

    // LẤY HÀM login TỪ STORE
    const { navigateTo, login } = useAppStore();

    const [isLogin, setIsLogin] = useState(true);
    const [form] = Form.useForm();

    useLayoutEffect(() => {
        const ctx = gsap.context(() => {
            const tl = gsap.timeline();
            tl.from(containerRef.current, { opacity: 0, duration: 1 })
                .from(".auth-visual", { x: -50, opacity: 0, duration: 0.8, ease: "power2.out" }, "-=0.5")
                .from(".auth-form-container", { x: 50, opacity: 0, duration: 0.8, ease: "power2.out" }, "-=0.6")
                .from(".stagger-item", { y: 20, opacity: 0, stagger: 0.1, duration: 0.5 }, "-=0.4");
        }, containerRef);
        return () => ctx.revert();
    }, []);

    const toggleMode = () => {
        gsap.to(".auth-form-content", {
            x: isLogin ? -20 : 20, opacity: 0, duration: 0.2,
            onComplete: () => {
                setIsLogin(!isLogin);
                form.resetFields();
                gsap.fromTo(".auth-form-content", { x: isLogin ? 20 : -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 });
            }
        });
    };

    const onFinish = async (values: AuthFormValues) => {
        // ==========================================
        // 🚪 CỬA BÍ MẬT DÀNH CHO DEV (MOCK LOGIN)
        // ==========================================
        if (values.username === 'admin_test' || values.username === 'user_test') {
            const mockRole = values.username.includes('admin') ? 'admin' : 'user';
            login(mockRole);
            message.success({ content: `[Bypass] Đăng nhập Test quyền ${mockRole.toUpperCase()}!`, key: 'auth' });
            navigateTo('dashboard');
            return; // Dừng hàm ngay tại đây, không chạy xuống phần gọi API nữa
        }

        // ==========================================
        // 🚀 CODE API GỐC CỦA BẠN (GIỮ NGUYÊN 100%)
        // ==========================================
        try {
            if (isLogin) {
                // --- XỬ LÝ ĐĂNG NHẬP ---
                message.loading({ content: 'Đang xác thực...', key: 'auth' });

                // 1. Gọi API Đăng nhập
                const loginRes = await axiosClient.post('/auth/login', {
                    email: values.username, // BE cần field email
                    password: values.password
                });

                // 2. Lưu Token vào LocalStorage để các hàm khác xài
                const token = loginRes.data.access_token;
                localStorage.setItem('access_token', token);

                // 3. Gọi API lấy thông tin Profile để biết User hay Admin
                const profileRes = await axiosClient.get('/profile/me');
                const userRole = profileRes.data.role;

                // 4. Lưu vào Store và chuyển trang
                login(userRole);
                // Giả định bạn có t('auth_welcome'), nếu lỗi bạn có thể thay bằng chuỗi "Đăng nhập thành công"
                message.success({ content: "Đăng nhập thành công", key: 'auth' });
                navigateTo('dashboard');

            } else {
                // --- XỬ LÝ ĐĂNG KÝ ---
                message.loading({ content: 'Đang tạo tài khoản...', key: 'auth' });

                // Gọi API Đăng ký (Mock tạm phone và username từ email để khỏi sửa UI)
                await axiosClient.post('/auth/register', {
                    email: values.username,
                    username: values.username.split('@')[0], // Lấy phần trước @ làm tên
                    phone: "0123456789", // Mock số điện thoại
                    password: values.password
                });

                message.success({
                    content: "Đăng ký thành công! Vui lòng đăng nhập.",
                    key: 'auth',
                    icon: <CheckCircleOutlined style={{ color: '#10b981' }} />,
                    duration: 3
                });
                toggleMode(); // Tự động trượt sang form Login
            }
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            console.error("Auth Error:", error);
            // Bắt lỗi từ Backend trả về (ví dụ: Sai pass, email đã tồn tại...)
            const errorMsg = error.response?.data?.detail || "Có lỗi xảy ra, vui lòng thử lại!";
            message.error({ content: errorMsg, key: 'auth' });
        }
    };

    const renderFloatingItem = (name: string, label: string, type: 'text' | 'password' = 'text', rules: Rule[] = []) => {
        return (
            <Form.Item name={name} rules={rules} className="floating-item">
                <div className="floating-input-group">
                    {type === 'password' ? (<Input.Password placeholder=" " />) : (<Input placeholder=" " />)}
                    <label className="floating-label">{label}</label>
                </div>
            </Form.Item>
        );
    };

    return (
        <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: { colorPrimary: '#ffffff', fontFamily: "'Inter', sans-serif" } }}>
            <div ref={containerRef} style={{ height: '100vh', width: '100vw', display: 'flex', background: '#000', overflow: 'hidden', color: 'white', fontFamily: "'Inter', sans-serif", position: 'relative' }}>

                <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'auto' }}>
                    <SplashCursor SIM_RESOLUTION={128} DYE_RESOLUTION={1024} DENSITY_DISSIPATION={1} VELOCITY_DISSIPATION={0.2} PRESSURE={0.8} SPLAT_FORCE={6000} CURL={30} COLOR_UPDATE_SPEED={10} />
                </div>

                <LanguageFloat fixed={true} />

                <div onClick={() => navigateTo('intro')} className="back-btn" style={{ position: 'absolute', top: 30, left: 30, zIndex: 100, display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: 'white', opacity: 0.7, transition: '0.3s' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ArrowLeftOutlined /></div>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>BACK TO INTRO</span>
                </div>

                <div className="auth-visual" style={{ flex: '1.2', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '60px', pointerEvents: 'none' }}>
                    <div style={{ position: 'relative', zIndex: 10 }}>
                        <h1 style={{
                            fontSize: '4rem',
                            fontWeight: 900,
                            lineHeight: 1.2,
                            marginBottom: '20px',
                            letterSpacing: '-1px',
                            textShadow: '0 10px 30px rgba(0,0,0,0.5)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start'
                        }}>
                            {t('auth_secure_future').split(' ').map((w, i) => (
                                <span key={i} style={{ display: 'block' }}>{w}</span>
                            ))}
                        </h1>
                        <p style={{ fontSize: '1.1rem', color: '#ccc', maxWidth: '400px', lineHeight: 1.6, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>
                            {t('auth_sys_desc')}
                        </p>
                    </div>
                </div>

                <div className="auth-form-container" style={{ flex: '0.8', background: 'rgba(10, 10, 10, 0.6)', backdropFilter: 'blur(20px)', borderLeft: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px', position: 'relative', zIndex: 10 }}>
                    <div className="auth-form-content" style={{ width: '100%', maxWidth: '400px' }}>
                        <div className="stagger-item" style={{ marginBottom: '40px' }}>
                            <h2 style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0 0 10px 0' }}>{isLogin ? t('auth_welcome') : t('auth_create')}</h2>
                            <p style={{ color: '#999', margin: 0 }}>{isLogin ? t('auth_sub_login') : t('auth_sub_register')}</p>
                        </div>

                        <Form form={form} layout="vertical" size="large" onFinish={onFinish} autoComplete="off">
                            {renderFloatingItem('username', 'Username or Email', 'text', [{ required: true, message: 'Please input!' }])}
                            {renderFloatingItem('password', 'Password', 'password', [{ required: true, message: 'Please input!' }])}
                            {!isLogin && (
                                <Form.Item name="confirm" dependencies={['password']} hasFeedback className="floating-item" rules={[{ required: true, message: 'Confirm password!' }, ({ getFieldValue }) => ({ validator(_, value) { if (!value || getFieldValue('password') === value) return Promise.resolve(); return Promise.reject(new Error('Passwords do not match!')); } })]}>
                                    <div className="floating-input-group"><Input.Password placeholder=" " /><label className="floating-label">Confirm Password</label></div>
                                </Form.Item>
                            )}
                            {isLogin && (<div className="stagger-item" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', fontSize: '14px' }}><Checkbox style={{ color: '#ccc' }}>Remember me</Checkbox><a style={{ color: '#fff', textDecoration: 'underline' }}>Forgot password?</a></div>)}
                            <Form.Item className="stagger-item">
                                <Button type="primary" htmlType="submit" block style={{ height: '55px', borderRadius: '30px', fontSize: '16px', fontWeight: 700, background: 'white', color: 'black', border: 'none', marginTop: '10px' }}>
                                    {isLogin ? t('btn_login') : t('btn_register')} <ArrowRightOutlined />
                                </Button>
                            </Form.Item>
                        </Form>

                        <div className="stagger-item" style={{ display: 'flex', alignItems: 'center', gap: '15px', color: '#666', margin: '30px 0' }}><div style={{ flex: 1, height: '1px', background: '#333' }}></div><span>OR CONTINUE WITH</span><div style={{ flex: 1, height: '1px', background: '#333' }}></div></div>
                        <div className="stagger-item" style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '40px' }}><SocialButton icon={<GoogleOutlined />} /><SocialButton icon={<GithubOutlined />} /></div>
                        <div className="stagger-item" style={{ textAlign: 'center', color: '#666' }}>{isLogin ? t('text_no_account') : t('text_have_account')} <span onClick={toggleMode} style={{ color: 'white', fontWeight: 700, cursor: 'pointer', marginLeft: '5px' }}>{isLogin ? t('btn_signup_switch') : t('btn_login_switch')}</span></div>
                    </div>
                </div>
            </div>

            <style>{`
                .floating-input-group { position: relative; margin-bottom: 5px; }
                .floating-input-group .ant-input, .floating-input-group .ant-input-password { background: rgba(0,0,0,0.3) !important; border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; height: 55px; color: white; padding-top: 20px; padding-left: 15px; transition: all 0.3s; }
                .floating-input-group .ant-input-password .ant-input { height: auto; padding-top: 0; padding-left: 0; border: none; background: transparent !important; }
                .floating-input-group:focus-within .ant-input, .floating-input-group:focus-within .ant-input-password { border-color: white !important; background: rgba(0,0,0,0.5) !important; }
                .floating-label { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #aaa; font-size: 16px; pointer-events: none; transition: all 0.2s ease-out; background: transparent; padding: 0 4px; }
                .floating-input-group:focus-within .floating-label, .floating-input-group:has(input:not(:placeholder-shown)) .floating-label { top: 12px; font-size: 11px; color: #fff; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase; }
                .back-btn:hover { opacity: 1 !important; transform: translateX(-5px); }
                .ant-input-password-icon { color: #aaa !important; }
                .ant-input-password-icon:hover { color: #fff !important; }
            `}</style>
        </ConfigProvider>
    );
};