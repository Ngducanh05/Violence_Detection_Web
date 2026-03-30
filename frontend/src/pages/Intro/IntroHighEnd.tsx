import React, { useLayoutEffect, useRef, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from '@studio-freight/lenis';
import { Button } from 'antd';
import { LoginOutlined, ArrowRightOutlined, DownOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// IMPORT COMPONENTS
import ScrollFloat from '../../components/animations/ScrollFloat';
import { LanguageFloat } from '../../components/common/LanguageFloat';

gsap.registerPlugin(ScrollTrigger);

interface Props {
    onEnterSystem: () => void;
}

// --- DỮ LIỆU ẢNH SEQUENCE (ĐÚNG TÊN VÀ ĐUÔI FILE) ---
const FIGHT_SEQUENCE = [
    "/images/fighting1.jpg",
    "/images/fighting2.jpg",
    "/images/fighting3.png",
    "/images/fighting4.jpg",
    "/images/fighting5.jpg",
];

const HERO_IMAGES = [
    "/images/hero1.jpg",
    "/images/hero2.jpg",
    "/images/hero3.jpg",
    "/images/hero4.jpg"]

const RevealText = ({ children, className, delay = 0, trigger }: { children: string, className?: string, delay?: number, trigger?: Element | string | null }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const el = containerRef.current;
        if (!el || !children) return;
        const ctx = gsap.context(() => {
            gsap.to(el.querySelectorAll(".word-inner"), {
                y: "0%", duration: 1, ease: "power4.out", stagger: 0.02, delay: delay,
                scrollTrigger: { trigger: trigger || el, start: "top 85%", toggleActions: "play none none reverse" }
            });
        }, containerRef);
        return () => ctx.revert();
    }, [children, delay, trigger]);
    const words = children.replace(/\s+/g, ' ').trim().split(" ");
    return (
        <div ref={containerRef} className={className} aria-label={children} style={{ position: 'relative' }}>
            <div aria-hidden="true">
                {words.map((word, i) => (
                    <React.Fragment key={i}>
                        <span style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', lineHeight: '1.2', paddingBottom: '5px' }}>
                            <span className="word-inner" style={{ display: 'inline-block', transform: 'translateY(110%)' }}>{word}</span>
                        </span>
                        {i < words.length - 1 && <span>&nbsp;</span>}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

const IntroHighEnd: React.FC<Props> = ({ onEnterSystem }) => {
    const { t } = useTranslation();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const crowdedSectionRef = useRef<HTMLDivElement>(null);
    const fightingSectionRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);

    const [currentImgIndex, setCurrentImgIndex] = useState(0);
    const [fightIdx, setFightIdx] = useState(0);
    const [isFightReady, setIsFightReady] = useState(false);

    // 1. Preload ảnh
    useEffect(() => {
        const preload = (src: string) => new Promise((res) => {
            const img = new Image();
            img.src = src;
            img.onload = () => res(true);
            img.onerror = () => res(false);
        });
        Promise.all(FIGHT_SEQUENCE.map(preload)).then(() => setIsFightReady(true));
    }, []);

    // 2. Vòng lặp ảnh (Fight Loop) - Đã đổi sang chạy liên tục khi ở trang Intro
    useEffect(() => {
        if (!isFightReady) return;
        const id = setInterval(() => {
            setFightIdx(prev => (prev + 1) % FIGHT_SEQUENCE.length);
        }, 1800); // 1.8 giây mỗi ảnh
        return () => clearInterval(id);
    }, [isFightReady]);

    // 3. Hero Slideshow
    useEffect(() => {
        const interval = setInterval(() => setCurrentImgIndex((p) => (p + 1) % HERO_IMAGES.length), 1500);
        return () => clearInterval(interval);
    }, []);

    // 4. Video Optimization logic
    useEffect(() => {
        const videos = document.querySelectorAll('video');
        const toggleVideos = (play: boolean) => {
            videos.forEach(v => { if (play) v.play().catch(() => { }); else v.pause(); });
        };
        const handleVisibilityChange = () => document.hidden ? toggleVideos(false) : toggleVideos(true);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            toggleVideos(false);
        };
    }, []);

    // --- GSAP ANIMATION ---
    useLayoutEffect(() => {
        let lenis: Lenis | null = null;
        const ctx = gsap.context(() => {
            lenis = new Lenis({
                duration: 1.2, easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                smoothWheel: true, orientation: 'vertical', gestureOrientation: 'vertical',
            });
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add((time) => lenis?.raf(time * 1000));

            // Section 3: Text Parallax (Chữ chạy nền)
            const rows = gsap.utils.toArray<HTMLElement>(".oil-text-row");
            rows.forEach((row, i) => {
                const direction = i % 2 === 0 ? -1 : 1;
                gsap.fromTo(row,
                    { xPercent: direction * -5 },
                    {
                        xPercent: direction * 40,
                        ease: "none",
                        scrollTrigger: {
                            trigger: fightingSectionRef.current,
                            start: "top bottom",
                            end: "bottom top",
                            scrub: 0.3,
                        }
                    }
                );
            });

            // Các Section khác
            const videoWrappers = gsap.utils.toArray<HTMLElement>('.showcase-video-wrapper');
            const mm = gsap.matchMedia();
            mm.add("(min-width: 768px)", () => {
                videoWrappers.forEach((el) => {
                    gsap.fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "power3.inOut", scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 0%", toggleActions: "play none none reverse" } });
                });
            });

            if (overlayRef.current && crowdedSectionRef.current) {
                gsap.fromTo(overlayRef.current, { opacity: 0.8 }, {
                    opacity: 0, ease: "power1.out",
                    scrollTrigger: { trigger: crowdedSectionRef.current, start: "top 100%", end: "top 70%", scrub: true }
                });
            }

            const tlHero = gsap.timeline({ scrollTrigger: { trigger: ".hero-section", start: "top top", end: "+=100%", scrub: 1, pin: true } });
            tlHero.to(".hero-slideshow", { scale: 1, borderRadius: "0px", width: "100%", height: "100%", ease: "power2.out" }, 0);
            tlHero.to(".hero-content", { y: -150, opacity: 0, scale: 0.8 }, 0);
            gsap.to(".scroll-indicator", { y: 10, repeat: -1, yoyo: true, duration: 0.8, ease: "power1.inOut" });

        }, wrapperRef);

        return () => {
            ctx.revert();
            if (lenis) {
                lenis.destroy();
                gsap.ticker.remove((time) => lenis?.raf(time * 1000));
            }
        };
    }, []);

    const STYLES = {
        fontBig: "clamp(4rem, 15vw, 20rem)",
        fontMedium: "clamp(2rem, 4vw, 4rem)",
    };

    const sectionStyle: React.CSSProperties = {
        height: '100vh', width: '100%', position: 'sticky', top: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', boxShadow: '0 -20px 60px rgba(0,0,0,0.5)',
        borderTopLeftRadius: '60px', borderTopRightRadius: '60px',
    };

    return (
        <div ref={wrapperRef} style={{ fontFamily: "'Inter', sans-serif", background: '#000' }}>
            <LanguageFloat />

            {/* SECTION 1: HERO */}
            <div className="hero-section" style={{ ...sectionStyle, borderRadius: 0, background: '#000', color: 'white', zIndex: 1, boxShadow: 'none' }}>
                <div className="hero-slideshow" style={{ width: '60%', height: '60%', position: 'absolute', zIndex: 1, overflow: 'hidden', borderRadius: '40px', background: '#111' }}>
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 2 }}></div>
                    <AnimatePresence mode="popLayout">
                        <motion.img key={currentImgIndex} src={HERO_IMAGES[currentImgIndex]} alt="Hero slide" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: "easeInOut" }} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }} />
                    </AnimatePresence>
                </div>
                <div className="hero-content" style={{ position: 'relative', zIndex: 10, textAlign: 'center', mixBlendMode: 'difference' }}>
                    <h1 style={{ fontSize: STYLES.fontBig, fontWeight: 900, lineHeight: 0.8, margin: 0, letterSpacing: '-0.05em' }}>
                        <RevealText>VDA</RevealText>
                    </h1>
                    <div style={{ fontSize: '1.5rem', letterSpacing: '0.5em', textTransform: 'uppercase', marginTop: '20px' }}>
                        <RevealText delay={0.3}>{t('intro_slogan')}</RevealText>
                    </div>
                </div>
                <div className="scroll-indicator" style={{ position: 'absolute', bottom: 50, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
                    <div style={{ width: 40, height: 60, border: '2px solid rgba(255,255,255,0.3)', borderRadius: 20, display: 'flex', justifyContent: 'center', padding: 10 }}>
                        <div style={{ width: 4, height: 10, background: 'white', borderRadius: 2 }} />
                    </div>
                    <DownOutlined style={{ display: 'block', margin: '10px auto', fontSize: 20, opacity: 0.7 }} />
                </div>
            </div>

            {/* SECTION 2: CROWDED */}
            <div ref={crowdedSectionRef} className="section-crowded" style={{ ...sectionStyle, background: '#E2E8F0', color: '#0F172A', zIndex: 2 }}>
                <div ref={overlayRef} className="dim-overlay" style={{ position: 'absolute', inset: 0, background: 'black', zIndex: 5, pointerEvents: 'none', opacity: 0 }}></div>
                <div className="showcase-container" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '80px', width: '100%', maxWidth: '1400px', padding: '0 5vw', alignItems: 'center', position: 'relative', zIndex: 6 }}>
                    <div className="showcase-video-wrapper" style={{ position: 'relative', borderRadius: '4px', overflow: 'hidden', boxShadow: '0 30px 60px -15px rgba(0,0,0,0.3)' }}>
                        <img src="/images/crowded.jpg" alt="Crowd" style={{ width: '100%', height: '60vh', objectFit: 'cover', display: 'block' }} />
                    </div>
                    <div>
                        <div style={{ overflow: 'hidden', marginBottom: '10px' }}>
                            <h3 style={{ color: '#64748B', fontWeight: 600, letterSpacing: '2px', fontSize: '14px', textTransform: 'uppercase' }}><RevealText>{t('intro_scenario_1_sub')}</RevealText></h3>
                        </div>
                        <h2 style={{ fontSize: STYLES.fontMedium, fontWeight: 800, lineHeight: 1, marginBottom: '30px', color: '#0F172A' }}>
                            <RevealText>{t('intro_scenario_1')}</RevealText>
                        </h2>
                        <div style={{ fontSize: '1.25rem', color: '#475569', lineHeight: 1.5 }}>
                            <RevealText delay={0.1}>{t('intro_desc_1_1')}</RevealText>
                            <RevealText delay={0.2}>{t('intro_desc_1_2')}</RevealText>
                            <RevealText delay={0.3}>{t('intro_desc_1_3')}</RevealText>
                            <RevealText delay={0.4}>{t('intro_desc_1_4')}</RevealText>
                        </div>
                    </div>
                </div>
            </div>

            {/* SECTION 3: FIGHTING (Lặp ảnh liên tục khi ở Intro) */}
            <div ref={fightingSectionRef} style={{ ...sectionStyle, background: '#0a0a0a', color: '#fff', zIndex: 3 }}>
                <div className="showcase-container" style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '80px', width: '100%', maxWidth: '1400px', padding: '0 5vw', alignItems: 'center', height: '100%' }}>
                    <div style={{ textAlign: 'right', position: 'relative', zIndex: 10 }}>
                        <div style={{ overflow: 'hidden', marginBottom: '10px', display: 'flex', justifyContent: 'flex-end' }}>
                            <h3 style={{ color: '#ef4444', fontWeight: 600, letterSpacing: '2px', fontSize: '14px', textTransform: 'uppercase' }}><RevealText>{t('intro_scenario_2_sub')}</RevealText></h3>
                        </div>
                        <h2 style={{ fontSize: STYLES.fontMedium, fontWeight: 800, lineHeight: 1, marginBottom: '30px' }}>
                            <RevealText>{t('intro_scenario_2')}</RevealText>
                        </h2>
                        <div style={{ fontSize: '1.25rem', color: '#9ca3af', lineHeight: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                            <RevealText delay={0.1}>{t('intro_desc_2_1')}</RevealText>
                            <RevealText delay={0.2}>{t('intro_desc_2_2')}</RevealText>
                            <RevealText delay={0.3}>{t('intro_desc_2_3')}</RevealText>
                            <RevealText delay={0.4}>{t('intro_desc_2_4')}</RevealText>
                        </div>
                    </div>
                    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', zIndex: 0, opacity: 1 }}>
                            {['VIOLENCE', 'DETECTED', 'WARNING', 'ANALYZING'].map((text, i) => (
                                <div key={i} className="oil-text-row" style={{ fontSize: '10vw', fontWeight: 900, whiteSpace: 'nowrap', lineHeight: 0.8, color: i % 2 === 0 ? 'rgba(255,255,255,0.15)' : 'transparent', WebkitTextStroke: i % 2 !== 0 ? '1px rgba(255,255,255,0.4)' : 'none', textTransform: 'uppercase' }}>{text} {text} {text}</div>
                            ))}
                        </div>
                        {/* Ảnh hình vuông 400x400 có màu và lặp liên tục */}
                        <div style={{ position: 'relative', zIndex: 10, width: '400px', height: '400px', background: '#000', border: '1px solid rgba(255,255,255,0.3)', boxShadow: '0 30px 100px rgba(0,0,0,0.8)' }}>
                            <img src={FIGHT_SEQUENCE[fightIdx]} alt="Scan" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                    </div>
                </div>
            </div>

            {/* SECTION 4: FOOTER */}
            <div style={{ ...sectionStyle, background: '#ffffff', color: '#000', flexDirection: 'column', zIndex: 4 }}>
                <div style={{ marginBottom: '40px' }}>
                    <ScrollFloat animationDuration={1.5} ease="back.out(2)" scrollStart="top bottom+=20%" scrollEnd="center center" stagger={0.1} textClassName="footer-title">
                        {t('intro_footer')}
                    </ScrollFloat>
                </div>
                <Button type="default" size="large" icon={<LoginOutlined />} onClick={onEnterSystem} style={{ height: '70px', padding: '0 60px', fontSize: '1.5rem', background: 'black', color: 'white', border: 'none', fontWeight: 700, textTransform: 'uppercase' }} className="hover:scale-105 transition-transform">{t('btn_access_dashboard')} <ArrowRightOutlined /></Button>
            </div>
            <style>{`.footer-title { color: #000 !important; font-size: clamp(3rem, 10vw, 8rem) !important; }`}</style>
        </div>
    );
};

export default IntroHighEnd;