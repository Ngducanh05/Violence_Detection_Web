import React, { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Button, ConfigProvider, theme } from 'antd';
import { LoginOutlined, ArrowDownOutlined, SecurityScanOutlined } from '@ant-design/icons';
import { useAppStore } from '../../store/store';
import { getTheme } from '../../theme/theme';

// Đăng ký Plugin
gsap.registerPlugin(ScrollTrigger);

interface Props {
    onEnterSystem: () => void;
}

const SplitText = ({ children, className, style }: { children: string, className?: string, style?: React.CSSProperties }) => {
    return (
        <span className={className} style={{ display: 'inline-block', ...style }}>
            {children.split('').map((char, i) => (
                <span key={i} className="char" style={{ display: 'inline-block', minWidth: char === ' ' ? '10px' : 'auto' }}>
                    {char}
                </span>
            ))}
        </span>
    );
};

const IntroGsap: React.FC<Props> = ({ onEnterSystem }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);

    // LẤY THEME TỪ STORE
    const { themeMode } = useAppStore();
    const currentTheme = getTheme(themeMode);

    // --- SỬA LỖI TẠI ĐÂY: Lấy SHADOWS ra cùng cấp với COLORS ---
    const { COLORS, FONTS, SHADOWS } = currentTheme;

    useLayoutEffect(() => {
        const ctx = gsap.context(() => {
            // 1. INTRO ANIMATION
            const chars = document.querySelectorAll('.char');
            gsap.fromTo(chars,
                { opacity: 0, y: 50, rotateX: -90 },
                {
                    duration: 1, opacity: 1, y: 0, rotateX: 0,
                    stagger: 0.02, ease: "back.out(1.7)",
                    onComplete: () => {
                        gsap.to(chars, {
                            textShadow: `0 0 10px ${COLORS.primary}`,
                            color: COLORS.text.main,
                            duration: 0.2, yoyo: true, repeat: 1
                        });
                    }
                }
            );

            // 2. PARALLAX
            ScrollTrigger.create({
                trigger: ".video-bg",
                start: "top top",
                end: "bottom bottom",
                pin: true,
                pinSpacing: false,
            });

            const sections = gsap.utils.toArray('.content-section');
            sections.forEach((sec: unknown) => {
                const element = sec as HTMLElement;
                gsap.fromTo(element,
                    { opacity: 0, scale: 0.8, filter: "blur(10px)" },
                    {
                        scrollTrigger: {
                            trigger: element,
                            start: "top 80%",
                            end: "top 50%",
                            scrub: 1,
                            toggleActions: "play none none reverse"
                        },
                        opacity: 1, scale: 1, filter: "blur(0px)",
                    }
                );
            });

        }, containerRef);

        return () => ctx.revert();
    }, [themeMode, COLORS]);

    return (
        <ConfigProvider
            theme={{
                algorithm: themeMode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
                token: { colorPrimary: COLORS.primary, fontFamily: FONTS.family }
            }}
        >
            <div ref={containerRef} style={{ background: COLORS.background, minHeight: '300vh', position: 'relative', transition: 'background 0.3s' }}>

                {/* BACKGROUND VIDEO */}
                <div className="video-bg" style={{ width: '100%', height: '100vh', position: 'absolute', top: 0, left: 0, zIndex: 0, overflow: 'hidden' }}>
                    <div style={{
                        position: 'absolute', inset: 0,
                        background: themeMode === 'dark'
                            ? 'radial-gradient(circle, rgba(2,6,23,0.3) 0%, rgba(2,6,23,1) 90%)'
                            : 'linear-gradient(to bottom, rgba(255,255,255,0.85), rgba(255,255,255,0.95))',
                        zIndex: 1
                    }} />

                    <div style={{
                        position: 'absolute', inset: 0, zIndex: 2,
                        background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%)',
                        backgroundSize: '100% 4px', pointerEvents: 'none',
                        opacity: themeMode === 'dark' ? 1 : 0.1
                    }} />

                    <video ref={videoRef} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: themeMode === 'dark' ? 0.4 : 0.2 }}>
                        <source src="https://cdn.pixabay.com/video/2019/04/20/22908-331663188_large.mp4" type="video/mp4" />
                    </video>
                </div>

                {/* CONTENT LAYERS */}
                <div style={{ position: 'relative', zIndex: 10 }}>

                    {/* SECTION 1: HERO */}
                    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px',
                                background: `${COLORS.primary}20`,
                                border: `1px solid ${COLORS.primary}50`,
                                borderRadius: '20px', color: COLORS.primary, marginBottom: '20px'
                            }}>
                                <span style={{ width: 8, height: 8, background: COLORS.primary, borderRadius: '50%', boxShadow: `0 0 10px ${COLORS.primary}` }} />
                                <span style={{ fontSize: '12px', letterSpacing: '2px', fontWeight: 700 }}>SYSTEM ONLINE</span>
                            </div>

                            <h1 style={{ fontSize: 'clamp(3rem, 7vw, 7rem)', fontWeight: 900, lineHeight: 1.1, margin: 0, color: COLORS.text.main }}>
                                <SplitText className="block">VIOLENCE</SplitText>
                                <span style={{
                                    background: COLORS.primaryGradient,
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    display: 'block'
                                }}>
                                    DETECTION AI
                                </span>
                            </h1>

                            <p style={{ color: COLORS.text.muted, fontSize: '1.2rem', marginTop: '20px', maxWidth: '600px', marginInline: 'auto' }}>
                                <SplitText>Hệ thống giám sát và cảnh báo sớm hành vi bạo lực dựa trên Deep Learning.</SplitText>
                            </p>
                        </div>

                        <div className="animate-bounce" style={{ position: 'absolute', bottom: '50px' }}>
                            <ArrowDownOutlined style={{ color: COLORS.text.muted, fontSize: '24px', opacity: 0.5 }} />
                        </div>
                    </div>

                    {/* SECTION 2: FEATURE */}
                    <div className="content-section" style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                        <div style={{
                            background: COLORS.surface,
                            border: `1px solid ${COLORS.border}`,
                            padding: '60px', borderRadius: '30px', maxWidth: '1000px',
                            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '50px',
                            // --- SỬA LỖI TẠI ĐÂY: Dùng trực tiếp SHADOWS ---
                            boxShadow: SHADOWS.card
                        }}>
                            <div>
                                <SecurityScanOutlined style={{ fontSize: '60px', color: COLORS.status.danger, marginBottom: '20px' }} />
                                <h2 style={{ fontSize: '3rem', fontWeight: 800, color: COLORS.text.main, margin: 0 }}>
                                    REAL-TIME <br /><span style={{ color: COLORS.status.danger }}>ANALYSIS</span>
                                </h2>
                                <p style={{ color: COLORS.text.muted, fontSize: '1.1rem', marginTop: '20px', lineHeight: 1.6 }}>
                                    Không còn độ trễ. AI phân tích từng khung hình trong thời gian thực (Real-time), phát hiện vũ khí và hành vi xô xát ngay khi nó vừa khởi phát.
                                </p>
                            </div>

                            <div style={{ background: '#0f172a', borderRadius: '10px', padding: '20px', fontFamily: 'monospace', color: '#10b981', fontSize: '14px', border: '1px solid #334155' }}>
                                <div>{`> INITIALIZING NEURAL NETWORK...`}</div>
                                <div style={{ color: '#38bdf8' }}>{`> LOADING MODEL: YOLOv8-Custom`}</div>
                                <div>{`> CONNECTING TO CAMERA FEED... [OK]`}</div>
                                <br />
                                <div style={{ color: '#94a3b8' }}>{`[10:24:01] ANALYZING FRAME 001... SAFE`}</div>
                                <div style={{ color: '#94a3b8' }}>{`[10:24:02] ANALYZING FRAME 002... SAFE`}</div>
                                <div style={{ color: '#ef4444', textShadow: '0 0 5px red' }}>{`[10:24:03] DETECTED: VIOLENCE (98.5%)`}</div>
                                <div style={{ color: '#ef4444' }}>{`> SENDING ALERT TO ADMIN...`}</div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3: CTA */}
                    <div className="content-section" style={{ height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ textAlign: 'center' }}>
                            <h2 style={{ fontSize: '4rem', fontWeight: 900, color: COLORS.text.main, marginBottom: '40px', letterSpacing: '-2px' }}>
                                READY TO DEPLOY?
                            </h2>
                            <Button
                                type="primary" size="large" onClick={onEnterSystem} icon={<LoginOutlined />}
                                style={{
                                    height: '70px', padding: '0 60px', fontSize: '1.5rem', borderRadius: '100px',
                                    background: COLORS.primaryGradient, border: 'none', fontWeight: 800,
                                    // --- SỬA LỖI TẠI ĐÂY: Dùng trực tiếp SHADOWS ---
                                    boxShadow: SHADOWS.glow
                                }}
                            >
                                ACCESS SYSTEM
                            </Button>
                        </div>
                    </div>

                </div>
            </div>
        </ConfigProvider>
    );
};

export default IntroGsap;