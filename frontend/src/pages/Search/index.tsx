import { useEffect, useState } from 'react';
import { Layout, Card, Input, Button, Space, Select, List, Tag, Pagination, message, Spin, Empty, Divider } from 'antd';
import {
    SearchOutlined,
    EyeOutlined,
    StarOutlined,
    StarFilled,
    MessageOutlined,
    CommentOutlined,
    SettingOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { searchApi, conversationsApi } from '@/services/api';
import { SearchResultItem } from '@/types';

const { Header, Sider, Content } = Layout;
const { Search } = Input;
const { Option } = Select;

const menuItems = [
    { key: '/', icon: <MessageOutlined />, label: '首页' },
    { key: '/conversations', icon: <CommentOutlined />, label: '会话管理' },
    { key: '/search', icon: <SearchOutlined />, label: '全局搜索' },
    { key: '/settings', icon: <SettingOutlined />, label: '系统配置' },
];

export default function SearchPage() {
    const navigate = useNavigate();
    const [keyword, setKeyword] = useState('');
    const [results, setResults] = useState<SearchResultItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 20,
        total: 0,
    });
    const [filters, setFilters] = useState({
        isFavorite: undefined as boolean | undefined,
    });
    const [availableProjects, setAvailableProjects] = useState<{ name: string; count: number; workspaceId?: string }[]>([]);
    const [selectedProject, setSelectedProject] = useState('');

    const handleNavigate = (path: string) => {
        window.location.href = path;
    };

    const fetchProjects = async () => {
        try {
            const response = await searchApi.getProjects();
            if (response.success) {
                setAvailableProjects(response.data.projects);
            }
        } catch (error) {
            console.error('Failed to fetch projects:', error);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleSearch = async () => {
        if (!keyword.trim()) {
            message.info('请输入搜索关键词');
            return;
        }

        setLoading(true);
        try {
            const response = await searchApi.search({
                q: keyword.trim(),
                workspaceId: selectedProject || undefined,
                isFavorite: filters.isFavorite,
                page: pagination.current,
                pageSize: pagination.pageSize,
            });

            if (response.success) {
                setResults(response.data.items);
                setPagination(prev => ({
                    ...prev,
                    total: response.data.total,
                }));
                message.success(`找到 ${response.data.total} 条结果 (耗时 ${response.data.searchTime.toFixed(2)}ms)`);
            } else {
                message.error(response.error?.message || '搜索失败');
            }
        } catch (error: any) {
            message.error(error.message || '搜索失败');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleFavorite = async (id: string, currentFavorite: boolean) => {
        try {
            const response = await conversationsApi.setFavorite(id, !currentFavorite);
            if (response.success) {
                setResults(prev => prev.map(r =>
                    r.id === id ? { ...r, isFavorite: !currentFavorite } : r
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
        navigate(`/conversations/${id}`);
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString('zh-CN');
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
                    <h2 style={{ margin: 0, fontSize: 18 }}>全局搜索</h2>
                </Header>
                <Content style={{
                    padding: 24,
                    background: '#f0f2f5',
                    minHeight: 280,
                }}>
                    <Card>
                        <Space direction="vertical" style={{ width: '100%' }} size="large">
                            <Search
                                placeholder="输入关键词搜索会话标题和内容..."
                                allowClear
                                enterButton={<Space><SearchOutlined />搜索</Space>}
                                size="large"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                onSearch={handleSearch}
                            />

                            <Space size="middle" wrap>
                                <Select
                                    placeholder="项目筛选"
                                    allowClear
                                    style={{ width: 200 }}
                                    value={selectedProject || undefined}
                                    onChange={setSelectedProject}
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
                                    }}
                                >
                                    <Option value="true">已收藏</Option>
                                    <Option value="false">未收藏</Option>
                                </Select>
                                <Button onClick={handleSearch} loading={loading}>
                                    搜索
                                </Button>
                            </Space>
                        </Space>
                    </Card>

                    <Divider />

                    <Card
                        title={`搜索结果${pagination.total > 0 ? ` (${pagination.total} 条)` : ''}`}
                        extra={
                            results.length > 0 ? (
                                <Pagination
                                    simple
                                    current={pagination.current}
                                    pageSize={pagination.pageSize}
                                    total={pagination.total}
                                    onChange={(page) => {
                                        setPagination(prev => ({ ...prev, current: page }));
                                        handleSearch();
                                    }}
                                />
                            ) : null
                        }
                    >
                        <Spin spinning={loading}>
                            {results.length > 0 ? (
                                <List
                                    itemLayout="vertical"
                                    dataSource={results}
                                    renderItem={(item) => (
                                        <List.Item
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
                                                    查看详情
                                                </Button>,
                                            ]}
                                        >
                                            <List.Item.Meta
                                                title={
                                                    <Space>
                                                        <span
                                                            onClick={() => handleViewDetail(item.id)}
                                                            style={{ cursor: 'pointer', color: '#1890ff' }}
                                                        >
                                                            {item.title || '无标题'}
                                                        </span>
                                                        {item.isFavorite && <StarFilled style={{ color: '#faad14', fontSize: 14 }} />}
                                                        {item.projectName && <Tag color="blue">{item.projectName}</Tag>}
                                                    </Space>
                                                }
                                                description={
                                                    <div>
                                                        <div style={{ marginBottom: 8 }}>
                                                            <span style={{ color: '#666' }}>
                                                                {item.preview || '无预览内容'}
                                                            </span>
                                                        </div>
                                                        <Space size={[8, 8]} wrap>
                                                            <Tag>{item.messageCount} 条消息</Tag>
                                                            {item.tags && item.tags.slice(0, 3).map((tag: string) => (
                                                                <Tag key={tag}>{tag}</Tag>
                                                            ))}
                                                            <Tag color="default">
                                                                {formatDate(item.updatedAt)}
                                                            </Tag>
                                                        </Space>
                                                    </div>
                                                }
                                            />
                                        </List.Item>
                                    )}
                                />
                            ) : (
                                <Empty description={loading ? '搜索中...' : '请输入关键词进行搜索'} />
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
                                showTotal={(total) => `共 ${total} 条结果`}
                                onChange={(page, pageSize) => {
                                    setPagination(prev => ({ ...prev, current: page, pageSize }));
                                    handleSearch();
                                }}
                            />
                        )}
                    </Card>
                </Content>
            </Layout>
        </Layout>
    );
}
