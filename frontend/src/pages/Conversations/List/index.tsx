import { useEffect, useState } from 'react';
import { Layout, Card, List, Tag, Pagination, Input, Select, Button, Space, message, Spin, Empty, Modal } from 'antd';
import {
    StarOutlined,
    StarFilled,
    MessageOutlined,
    CommentOutlined,
    SearchOutlined,
    SettingOutlined,
    EyeOutlined,
} from '@ant-design/icons';
import { conversationsApi, searchApi } from '@/services/api';
import { ConversationListItem } from '@/types';

const { Header, Sider, Content } = Layout;
const { Search } = Input;
const { Option } = Select;

const menuItems = [
    { key: '/', icon: <MessageOutlined />, label: '首页' },
    { key: '/conversations', icon: <CommentOutlined />, label: '会话管理' },
    { key: '/search', icon: <SearchOutlined />, label: '全局搜索' },
    { key: '/settings', icon: <SettingOutlined />, label: '系统配置' },
];

export default function ConversationList() {
    const [conversations, setConversations] = useState<ConversationListItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 20,
        total: 0,
    });
    const [filters, setFilters] = useState({
        isFavorite: undefined as boolean | undefined,
        projectName: '',
        searchKeyword: '',
    });
    const [availableTags, setAvailableTags] = useState<{ name: string; count: number }[]>([]);
    const [availableProjects, setAvailableProjects] = useState<{ name: string; count: number; workspaceId?: string }[]>([]);

    const handleNavigate = (path: string) => {
        window.location.href = path;
    };

    const fetchConversations = async () => {
        setLoading(true);
        try {
            const response = await conversationsApi.getList({
                page: pagination.current,
                pageSize: pagination.pageSize,
                isFavorite: filters.isFavorite,
                projectName: filters.projectName || undefined,
                searchKeyword: filters.searchKeyword || undefined,
            });
            if (response.success) {
                setConversations(response.data.data);
                setPagination(prev => ({
                    ...prev,
                    total: response.data.total,
                }));
            } else {
                message.error(response.error?.message || '获取会话列表失败');
            }
        } catch (error: any) {
            message.error(error.message || '获取会话列表失败');
        } finally {
            setLoading(false);
        }
    };

    const fetchFilters = async () => {
        try {
            const [tagsRes, projectsRes] = await Promise.all([
                searchApi.getTags(),
                searchApi.getProjects(),
            ]);
            if (tagsRes.success) {
                setAvailableTags(tagsRes.data.tags);
            }
            if (projectsRes.success) {
                setAvailableProjects(projectsRes.data.projects);
            }
        } catch (error) {
            console.error('Failed to fetch filters:', error);
        }
    };

    useEffect(() => {
        fetchConversations();
        fetchFilters();
    }, [pagination.current, pagination.pageSize, filters]);

    const handleToggleFavorite = async (id: string, currentFavorite: boolean) => {
        try {
            const response = await conversationsApi.setFavorite(id, !currentFavorite);
            if (response.success) {
                setConversations(prev => prev.map(c =>
                    c.id === id ? { ...c, isFavorite: !currentFavorite } : c
                ));
                message.success(currentFavorite ? '已取消收藏' : '已收藏');
            } else {
                message.error(response.error?.message || '操作失败');
            }
        } catch (error: any) {
            message.error(error.message || '操作失败');
        }
    };

    const handleViewDetail = (id: string) => {
        window.location.href = `/conversations/${id}`;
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
                                color: window.location.pathname === item.key ? '#1890ff' : 'rgba(255, 255, 255, 0.65)',
                                background: window.location.pathname === item.key ? '#1890ff' : 'transparent',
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
                    <h2 style={{ margin: 0, fontSize: 18 }}>会话管理</h2>
                </Header>
                <Content style={{
                    padding: 24,
                    background: '#f0f2f5',
                    minHeight: 280,
                }}>
                    <Card
                        title={
                            <Space>
                                <Search
                                    placeholder="搜索标题或内容预览"
                                    allowClear
                                    style={{ width: 300 }}
                                    onSearch={(value) => {
                                        setFilters(prev => ({ ...prev, searchKeyword: value }));
                                        setPagination(prev => ({ ...prev, current: 1 }));
                                    }}
                                />
                                <Select
                                    placeholder="项目筛选"
                                    allowClear
                                    style={{ width: 200 }}
                                    value={filters.projectName || undefined}
                                    onChange={(value) => {
                                        setFilters(prev => ({ ...prev, projectName: value || '' }));
                                        setPagination(prev => ({ ...prev, current: 1 }));
                                    }}
                                >
                                    {availableProjects.map(p => (
                                        <Option key={p.name} value={p.name}>{p.name} ({p.count})</Option>
                                    ))}
                                </Select>
                                <Select
                                    placeholder="收藏状态"
                                    allowClear
                                    style={{ width: 150 }}
                                    value={filters.isFavorite !== undefined ? (filters.isFavorite ? 'true' : 'false') : undefined}
                                    onChange={(value) => {
                                        setFilters(prev => ({
                                            ...prev,
                                            isFavorite: value === 'true' ? true : value === 'false' ? false : undefined
                                        }));
                                        setPagination(prev => ({ ...prev, current: 1 }));
                                    }}
                                >
                                    <Option value="true">已收藏</Option>
                                    <Option value="false">未收藏</Option>
                                </Select>
                            </Space>
                        }
                        extra={`共 ${pagination.total} 条会话`}
                    >
                        <Spin spinning={loading}>
                            {conversations.length > 0 ? (
                                <List
                                    grid={{ gutter: 16, column: 1, md: 2, lg: 3 }}
                                    dataSource={conversations}
                                    renderItem={(item) => (
                                        <List.Item>
                                            <Card
                                                className="conversation-card"
                                                hoverable
                                                actions={[
                                                    <Button
                                                        type="text"
                                                        icon={item.isFavorite ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                                                        onClick={() => handleToggleFavorite(item.id, item.isFavorite)}
                                                    >
                                                        {item.isFavorite ? '已收藏' : '收藏'}
                                                    </Button>,
                                                    <Button
                                                        type="text"
                                                        icon={<EyeOutlined />}
                                                        onClick={() => handleViewDetail(item.id)}
                                                    >
                                                        查看
                                                    </Button>,
                                                ]}
                                                onClick={() => handleViewDetail(item.id)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <Card.Meta
                                                    title={
                                                        <Space>
                                                            <span style={{
                                                                maxWidth: 200,
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                            }}>
                                                                {item.title || '无标题'}
                                                            </span>
                                                            {item.isFavorite && <StarFilled style={{ color: '#faad14', fontSize: 14 }} />}
                                                        </Space>
                                                    }
                                                    description={
                                                        <div>
                                                            <div style={{ marginBottom: 8 }}>
                                                                {item.preview ? (
                                                                    <span style={{ color: '#666' }}>
                                                                        {item.preview.substring(0, 100)}{item.preview.length > 100 ? '...' : ''}
                                                                    </span>
                                                                ) : (
                                                                    <span style={{ color: '#999' }}>无预览内容</span>
                                                                )}
                                                            </div>
                                                            <Space size={[8, 8]} wrap>
                                                                {item.projectName && (
                                                                    <Tag color="blue">{item.projectName}</Tag>
                                                                )}
                                                                <Tag>{item.messageCount} 条消息</Tag>
                                                                {item.tags && item.tags.length > 0 && item.tags.slice(0, 3).map(tag => (
                                                                    <Tag key={tag}>{tag}</Tag>
                                                                ))}
                                                                <Tag color="default">
                                                                    {new Date(item.createdAt).toLocaleDateString()}
                                                                </Tag>
                                                            </Space>
                                                        </div>
                                                    }
                                                />
                                            </Card>
                                        </List.Item>
                                    )}
                                />
                            ) : (
                                <Empty description="暂无会话数据，请先扫描工作区" />
                            )}
                        </Spin>

                        {pagination.total > 0 && (
                            <Pagination
                                style={{ marginTop: 16, textAlign: 'center' }}
                                current={pagination.current}
                                pageSize={pagination.pageSize}
                                total={pagination.total}
                                showSizeChanger
                                showQuickJumper
                                showTotal={(total) => `共 ${total} 条`}
                                onChange={(page, pageSize) => {
                                    setPagination(prev => ({ ...prev, current: page, pageSize }));
                                }}
                            />
                        )}
                    </Card>
                </Content>
            </Layout>
        </Layout>
    );
}
