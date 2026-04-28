import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout, Card, Button, Space, Tag, message, Spin, Empty, Typography, Divider } from 'antd';
import {
    ArrowLeftOutlined,
    StarOutlined,
    StarFilled,
    TagOutlined,
    CopyOutlined,
    MessageOutlined,
    CommentOutlined,
    SearchOutlined,
    SettingOutlined,
} from '@ant-design/icons';
import { conversationsApi } from '@/services/api';
import { ConversationRecord, Message } from '@/types';

const { Header, Sider, Content } = Layout;
const { Title, Text, Paragraph } = Typography;

const menuItems = [
    { key: '/', icon: <MessageOutlined />, label: '首页' },
    { key: '/conversations', icon: <CommentOutlined />, label: '会话管理' },
    { key: '/search', icon: <SearchOutlined />, label: '全局搜索' },
    { key: '/settings', icon: <SettingOutlined />, label: '系统配置' },
];

export default function ConversationDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [conversation, setConversation] = useState<ConversationRecord | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);

    const handleNavigate = (path: string) => {
        window.location.href = path;
    };

    const fetchDetail = async () => {
        if (!id) return;

        setLoading(true);
        try {
            const response = await conversationsApi.getDetail(id);
            if (response.success) {
                setConversation(response.data.conversation);
                setMessages(response.data.messages);
            } else {
                message.error(response.error?.message || '获取会话详情失败');
            }
        } catch (error: any) {
            message.error(error.message || '获取会话详情失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDetail();
    }, [id]);

    const handleToggleFavorite = async () => {
        if (!conversation) return;

        try {
            const response = await conversationsApi.setFavorite(
                conversation.id,
                conversation.is_favorite !== 1
            );
            if (response.success) {
                setConversation(prev => prev ? {
                    ...prev,
                    is_favorite: prev.is_favorite === 1 ? 0 : 1,
                } : null);
                message.success(conversation.is_favorite === 1 ? '已取消收藏' : '已收藏');
            } else {
                message.error(response.error?.message || '操作失败');
            }
        } catch (error: any) {
            message.error(error.message || '操作失败');
        }
    };

    const handleCopyMessage = async (content: string) => {
        try {
            await navigator.clipboard.writeText(content);
            message.success('已复制到剪贴板');
        } catch (error) {
            message.error('复制失败');
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleString('zh-CN');
    };

    const getRoleName = (role: string) => {
        switch (role) {
            case 'user': return '用户';
            case 'assistant': return 'AI 助手';
            case 'system': return '系统';
            default: return role;
        }
    };

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'user': return '#1890ff';
            case 'assistant': return '#52c41a';
            case 'system': return '#faad14';
            default: return '#999';
        }
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider theme="dark" collapsible>
                <div style={{
                    height: 64,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: 'bold',
                }}>
                    Trae Dashboard
                </div>
                <div style={{ padding: '16px 0' }}>
                    {menuItems.map(item => (
                        <div
                            key={item.key}
                            onClick={() => handleNavigate(item.key)}
                            style={{
                                padding: '12px 24px',
                                cursor: 'pointer',
                                color: window.location.pathname.startsWith(item.key) ? '#1890ff' : 'rgba(255, 255, 255, 0.65)',
                                background: window.location.pathname.startsWith(item.key) ? '#1890ff' : 'transparent',
                                transition: 'all 0.2s',
                            }}
                        >
                            <span style={{ marginRight: 12 }}>{item.icon}</span>
                            {item.label}
                        </div>
                    ))}
                </div>
            </Sider>
            <Layout>
                <Header style={{
                    background: '#fff',
                    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 24px',
                }}>
                    <Space>
                        <Button
                            icon={<ArrowLeftOutlined />}
                            onClick={() => navigate('/conversations')}
                        >
                            返回列表
                        </Button>
                        <Title level={4} style={{ margin: 0 }}>
                            {conversation?.title || '无标题'}
                        </Title>
                    </Space>
                </Header>
                <Content style={{
                    padding: 24,
                    background: '#f0f2f5',
                    minHeight: 280,
                }}>
                    <Spin spinning={loading}>
                        {conversation ? (
                            <div>
                                <Card title="会话信息" size="small" style={{ marginBottom: 16 }}>
                                    <Space size={[24, 8]} wrap>
                                        <div>
                                            <Text type="secondary">项目：</Text>
                                            <Text>{conversation.project_name || '未知'}</Text>
                                        </div>
                                        <div>
                                            <Text type="secondary">消息数：</Text>
                                            <Text>{conversation.message_count}</Text>
                                        </div>
                                        <div>
                                            <Text type="secondary">创建时间：</Text>
                                            <Text>{formatDate(conversation.created_at)}</Text>
                                        </div>
                                        <div>
                                            <Text type="secondary">最后更新：</Text>
                                            <Text>{formatDate(conversation.updated_at)}</Text>
                                        </div>
                                        <div>
                                            <Button
                                                icon={conversation.is_favorite === 1 ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                                                onClick={handleToggleFavorite}
                                            >
                                                {conversation.is_favorite === 1 ? '已收藏' : '收藏'}
                                            </Button>
                                        </div>
                                    </Space>
                                    {conversation.tags && JSON.parse(conversation.tags || '[]').length > 0 && (
                                        <div style={{ marginTop: 8 }}>
                                            <Text type="secondary">标签：</Text>
                                            <Space size={[4, 4]} wrap style={{ marginLeft: 8 }}>
                                                {JSON.parse(conversation.tags || '[]').map((tag: string) => (
                                                    <Tag key={tag}>{tag}</Tag>
                                                ))}
                                            </Space>
                                        </div>
                                    )}
                                </Card>

                                <Card title={`消息列表 (${messages.length} 条)`}>
                                    {messages.length > 0 ? (
                                        messages.map((msg, index) => (
                                            <div key={msg.id || index} style={{ marginBottom: 24 }}>
                                                <div style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    marginBottom: 8,
                                                }}>
                                                    <Tag color={getRoleColor(msg.role)}>
                                                        {getRoleName(msg.role)}
                                                    </Tag>
                                                    <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                                                        {formatDate(msg.timestamp)}
                                                    </Text>
                                                    <Button
                                                        type="text"
                                                        size="small"
                                                        icon={<CopyOutlined />}
                                                        onClick={() => handleCopyMessage(msg.content)}
                                                        style={{ marginLeft: 8 }}
                                                    >
                                                        复制
                                                    </Button>
                                                </div>
                                                <Card
                                                    size="small"
                                                    style={{
                                                        background: msg.role === 'user' ? '#e6f7ff' :
                                                            msg.role === 'assistant' ? '#fff' : '#fffbe6',
                                                        border: msg.role === 'user' ? '1px solid #91d5ff' :
                                                            msg.role === 'assistant' ? '1px solid #d9d9d9' : '1px solid #ffe58f',
                                                    }}
                                                >
                                                    <Paragraph
                                                        style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                                                    >
                                                        {msg.content}
                                                    </Paragraph>
                                                </Card>
                                                {index < messages.length - 1 && <Divider />}
                                            </div>
                                        ))
                                    ) : (
                                        <Empty description="暂无消息" />
                                    )}
                                </Card>
                            </div>
                        ) : (
                            <Empty description="会话不存在" />
                        )}
                    </Spin>
                </Content>
            </Layout>
        </Layout>
    );
}
