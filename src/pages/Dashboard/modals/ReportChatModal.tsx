// FILE: src/pages/Dashboard/modals/ReportChatModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Modal, Typography, Tag, Input, Button } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

// TRỎ VỀ ĐÚNG FILE DATABASE CHUẨN
import { ReportItem } from '../../../types/database';
import { ThemeType } from '../../../theme/theme';
// import axiosClient from '../../../api/axiosClient';

const { Title, Text } = Typography;

interface ChatMessage { id: string; sender: string; text: string; time: string; }

interface ReportChatModalProps {
    selectedReport: ReportItem | null;
    setSelectedReport: (report: ReportItem | null) => void;
    role: 'admin' | 'user';
    themeMode: 'light' | 'dark';
    themeStyles: ThemeType;
}

export const ReportChatModal: React.FC<ReportChatModalProps> = ({
    selectedReport, setSelectedReport, role, themeMode, themeStyles
}) => {
    const { t } = useTranslation();
    const { COLORS, SHADOWS } = themeStyles;

    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const chatContainerRef = useRef<HTMLDivElement>(null);

    // KẾT NỐI API THẬT: Lấy tin nhắn ngay khi Modal vừa mở lên
    useEffect(() => {
        if (selectedReport) {
            const fetchMessages = async () => {
                try {
                    // Mở comment khi có BE
                    // const res = await axiosClient.get(`/reports/${selectedReport.id}/messages`);
                    // setChatMessages(res.data);

                    setChatMessages([]); // Tạm thời để mảng rỗng vì chưa có dữ liệu
                } catch (error) {
                    console.error("Lỗi lấy tin nhắn", error);
                }
            };
            fetchMessages();
        }
    }, [selectedReport]);

    // Luôn cuộn xuống tin nhắn mới nhất
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatMessages]);

    const handleSendMessage = async () => {
        if (!chatInput.trim() || !selectedReport) return;

        const newMessage: ChatMessage = {
            id: Date.now().toString(),
            sender: role === 'admin' ? 'Admin' : 'You',
            text: chatInput,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        // Cập nhật giao diện ngay lập tức (Optimistic UI) cho cảm giác mượt mà
        setChatMessages(prev => [...prev, newMessage]);
        setChatInput('');

        try {
            // Gửi tin nhắn lên Backend
            // await axiosClient.post(`/reports/${selectedReport.id}/messages`, { text: newMessage.text });
        } catch (error) {
            console.error("Gửi tin nhắn thất bại", error);
        }
    };

    if (!selectedReport) return null;

    return (
        <Modal
            title={<span style={{ color: COLORS.text.main, fontSize: '18px' }}>{t('modal_report_detail')}</span>}
            open={!!selectedReport}
            onCancel={() => setSelectedReport(null)}
            footer={null}
            width={600}
            centered
            styles={{
                header: { backgroundColor: 'transparent', borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '16px' },
                body: { padding: 0, overflow: 'hidden', borderRadius: '16px', backgroundColor: themeMode === 'dark' ? '#0f172a' : '#ffffff' }
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', height: '60vh', maxHeight: '600px' }}>
                <div style={{ padding: '16px 24px', background: themeMode === 'dark' ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderBottom: `1px solid ${COLORS.border}` }}>
                    <Title level={5} style={{ margin: '0 0 8px 0', color: COLORS.text.main }}>{selectedReport.title}</Title>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: COLORS.text.muted }}>
                        <span>ID: <Text code>{selectedReport.id}</Text></span>
                        <span>{t('date')}: {selectedReport.date}</span>
                        <Tag color={selectedReport.result === 'VIOLENCE FOUND' ? 'red' : 'green'}>{selectedReport.result}</Tag>
                    </div>
                </div>

                <div ref={chatContainerRef} className="custom-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', background: COLORS.background }}>
                    {chatMessages.length === 0 ? (
                        <div style={{ textAlign: 'center', color: COLORS.text.muted, marginTop: '20px' }}>Hệ thống đang chờ kết nối...</div>
                    ) : (
                        chatMessages.map(msg => {
                            const isMyMessage = (role === 'user' && msg.sender === 'You') || (role === 'admin' && msg.sender === 'Admin');
                            return (
                                <div key={msg.id} style={{ display: 'flex', justifyContent: isMyMessage ? 'flex-end' : 'flex-start' }}>
                                    <div style={{ maxWidth: '80%' }}>
                                        <div style={{ padding: '12px 16px', background: isMyMessage ? COLORS.primaryGradient : (themeMode === 'dark' ? '#1e293b' : '#ffffff'), borderRadius: '16px', borderBottomRightRadius: isMyMessage ? '4px' : '16px', borderTopLeftRadius: !isMyMessage ? '4px' : '16px', color: isMyMessage ? '#fff' : COLORS.text.main, boxShadow: SHADOWS.card }}>
                                            <div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px', textAlign: isMyMessage ? 'right' : 'left' }}>{msg.sender} • {msg.time}</div>
                                            <div style={{ wordBreak: 'break-word', lineHeight: 1.5 }}>{msg.text}</div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', padding: '12px', borderTop: `1px solid ${COLORS.border}`, background: themeMode === 'dark' ? '#1e293b' : '#ffffff' }}>
                    <Input placeholder={t('ph_type_message')} value={chatInput} onChange={e => setChatInput(e.target.value)} onPressEnter={handleSendMessage} style={{ flex: 1, marginRight: '10px', borderRadius: '20px', backgroundColor: themeMode === 'dark' ? '#0f172a' : '#f8fafc', color: COLORS.text.main, border: `1px solid ${COLORS.border}` }} />
                    <Button type="primary" shape="circle" icon={<SendOutlined />} onClick={handleSendMessage} style={{ background: COLORS.primaryGradient, border: 'none' }} />
                </div>
            </div>
        </Modal>
    );
};