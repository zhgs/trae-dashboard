import { useEffect } from 'react';
import { Layout, Card, Row, Col, Statistic, Button, List, Tag, Spin, message } from 'antd';
import {
    MessageOutlined,
    CommentOutlined,
    FolderOutlined,
    StarOutlined,
    SearchOutlined,
    SettingOutlined,
    PlayCircleOutlined,
    PauseCircleOutlined,
} from '@ant-design/icons';
import { useAppStore } from '@/store';
import { statsApi, scanApi } from '@/services/api';

const { Header, Sider, Content } = Layout;

const menuItems = [
    {
        key: '/',
        icon: <MessageOutlined />,
        label: '首页',
    },
    {
        key: '/conversations',
        icon: <CommentOutlined />,
        label: '会话管理',
    },
    {
        key: '/search',
        icon: <SearchOutlined />,
        label: '全局搜索',
    },
    {
        key: '/settings',
        icon: <SettingOutlined />,
        label: '系统配置',
    },
];

export default function Dashboard() {
    const { stats, statsLoading, scanState, refreshStats, isWatching, toggleWatcher } = useAppStore();

    useEffect(() => {
        refreshStats();
    }, [refreshStats]);

    const handleNavigate = (path: string) => {
        window.location.href = path;
    };

    const handleStartScan = async () => {
        try {
            message.loading({ content: '开始扫描...', key: 'scan' });
            const response = await scanApi.start();
            if (response.success) {
                message.success({ content: '扫描已启动', key: 'scan' });
            } else {
                message.error({ content: response.error?.message || '启动扫描失败', key: 'scan' });
            }
        } catch (error: any) {
            message.error({ content: error.message || '启动扫描失败', key: 'scan' });
        }
    };

    const handleToggleWatcher = () => {
        toggleWatcher(!isWatching);
        message.success(isWatching ? '监听已关闭' : '监听已开启');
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
                            onMouseEnter={(e) => {
                                if (window.location.pathname !== item.key) {
                                    e.currentTarget.style.color = '#fff';
                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (window.location.pathname !== item.key) {
                                    e.currentTarget.style.color = 'rgba(255, 255, 255, 0.65)';
                                    e.currentTarget.style.background = 'transparent';
                                }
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
                    <h2 style={{ margin: 0, fontSize: 18 }}>首页</h2>
                </Header>
                <Content style={{
                    padding: 24,
                    background: '#f0f2f5',
                    minHeight: 280,
                }}>
                    <Row gutter={[16, 16]}>
                        <Col xs={24} sm={12} md={6}>
                            <Card className="stat-card">
                                <Statistic
                                    title="会话总数"
                                    value={stats?.totalConversations || 0}
                                    prefix={<CommentOutlined style={{ color: '#1890ff' }} />}
                                    loading={statsLoading}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} md={6}>
                            <Card className="stat-card">
                                <Statistic
                                    title="消息总数"
                                    value={stats?.totalMessages || 0}
                                    prefix={<MessageOutlined style={{ color: '#52c41a' }} />}
                                    loading={statsLoading}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} md={6}>
                            <Card className="stat-card">
                                <Statistic
                                    title="工作区数"
                                    value={stats?.totalWorkspaces || 0}
                                    prefix={<FolderOutlined style={{ color: '#faad14' }} />}
                                    loading={statsLoading}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} sm={12} md={6}>
                            <Card className="stat-card">
                                <Statistic
                                    title="收藏数"
                                    value={stats?.favoriteCount || 0}
                                    prefix={<StarOutlined style={{ color: '#f5222d' }} />}
                                    loading={statsLoading}
                                />
                            </Card>
                        </Col>
                    </Row>

                    <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                        <Col xs={24} md={12}>
                            <Card title="快捷操作" extra={
                                <Button size="small" onClick={refreshStats} loading={statsLoading}>
                                    刷新
                                </Button>
                            }>
                                <List
                                    dataSource={[
                                        {
                                            title: '开始扫描',
                                            description: '扫描所有工作区的会话数据',
                                            icon: <PlayCircleOutlined />,
                                            action: handleStartScan,
                                            disabled: scanState?.status === 'running',
                                        },
                                        {
                                            title: isWatching ? '关闭监听' : '开启监听',
                                            description: isWatching ? '停止监听文件变更' : '监听文件变更并自动同步',
                                            icon: isWatching ? <PauseCircleOutlined /> : <PlayCircleOutlined />,
                                            action: handleToggleWatcher,
                                        },
                                    ]}
                                    renderItem={(item) => (
                                        <List.Item
                                            actions={[
                                                <Button
                                                    type="primary"
                                                    onClick={item.action}
                                                    disabled={item.disabled}
                                                >
                                                    {item.title}
                                                </Button>
                                            ]}
                                        >
                                            <List.Item.Meta
                                                avatar={item.icon}
                                                title={item.title}
                                                description={item.description}
                                            />
                                        </List.Item>
                                    )}
                                />
                            </Card>
                        </Col>
                        <Col xs={24} md={12}>
                            <Card title="扫描状态">
                                {scanState ? (
                                    <div>
                                        <p>状态: {
                                            scanState.status === 'running' ? <Tag color="processing">运行中</Tag> :
                                                scanState.status === 'completed' ? <Tag color="success">已完成</Tag> :
                                                    scanState.status === 'error' ? <Tag color="error">出错</Tag> :
                                                        <Tag>空闲</Tag>
                                        }</p>
                                        {scanState.progress && (
                                            <p>进度: {scanState.progress.current} / {scanState.progress.total}</p>
                                        )}
                                        {scanState.results && (
                                            <div>
                                                <p>扫描结果:</p>
                                                <ul>
                                                    <li>工作区: {scanState.results.totalWorkspaces}</li>
                                                    <li>会话: {scanState.results.totalConversations}</li>
                                                    <li>新增: {scanState.results.newConversations}</li>
                                                    <li>更新: {scanState.results.updatedConversations}</li>
                                                    {scanState.results.errors > 0 && (
                                                        <li style={{ color: '#f5222d' }}>错误: {scanState.results.errors}</li>
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                        {scanState.error && (
                                            <p style={{ color: '#f5222d' }}>错误: {scanState.error}</p>
                                        )}
                                    </div>
                                ) : (
                                    <p>暂无扫描记录</p>
                                )}
                            </Card>
                        </Col>
                    </Row>

                    <Card title="使用说明" style={{ marginTop: 16 }}>
                        <List
                            dataSource={[
                                '1. 在「系统配置 > 路径管理」中添加 Trae 工作区路径',
                                '2. 在「首页」点击「开始扫描」解析会话数据',
                                '3. 在「会话管理」查看和管理所有会话',
                                '4. 在「全局搜索」搜索会话内容',
                            ]}
                            renderItem={(item) => <List.Item>{item}</List.Item>}
                        />
                    </Card>
                </Content>
            </Layout>
        </Layout>
    );
}
