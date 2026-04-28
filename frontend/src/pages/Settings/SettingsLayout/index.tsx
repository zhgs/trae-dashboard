import { Layout, Menu, Card } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
    FolderOutlined,
    EyeOutlined,
    DownloadOutlined,
    DatabaseOutlined,
    FileTextOutlined,
    MessageOutlined,
    CommentOutlined,
    SearchOutlined,
    SettingOutlined,
} from '@ant-design/icons';

const { Header, Sider, Content } = Layout;

const menuItems = [
    { key: '/', icon: <MessageOutlined />, label: '首页' },
    { key: '/conversations', icon: <CommentOutlined />, label: '会话管理' },
    { key: '/search', icon: <SearchOutlined />, label: '全局搜索' },
    { key: '/settings', icon: <SettingOutlined />, label: '系统配置' },
];

const settingsMenuItems = [
    { key: '/settings/paths', icon: <FolderOutlined />, label: '路径管理' },
    { key: '/settings/watcher', icon: <EyeOutlined />, label: '监听设置' },
    { key: '/settings/export', icon: <DownloadOutlined />, label: '数据导出' },
    { key: '/settings/backup', icon: <DatabaseOutlined />, label: '备份恢复' },
    { key: '/settings/logs', icon: <FileTextOutlined />, label: '日志查看' },
];

export default function SettingsLayout() {
    const navigate = useNavigate();
    const location = useLocation();

    const handleNavigate = (path: string) => {
        window.location.href = path;
    };

    const handleSettingsNavigate = (path: string) => {
        navigate(path);
    };

    const getActiveKey = () => {
        const path = location.pathname;
        if (path === '/settings' || path === '/settings/') {
            return '/settings/paths';
        }
        return path;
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
                                color: location.pathname.startsWith(item.key) && item.key !== '/' ? '#1890ff' :
                                    location.pathname === item.key ? '#1890ff' : 'rgba(255, 255, 255, 0.65)',
                                background: location.pathname.startsWith(item.key) && item.key !== '/' ? '#1890ff' :
                                    location.pathname === item.key ? '#1890ff' : 'transparent',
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
                    <h2 style={{ margin: 0, fontSize: 18 }}>系统配置</h2>
                </Header>
                <Layout style={{ background: '#f0f2f5' }}>
                    <Sider width={200} style={{ background: '#fff' }}>
                        <Menu
                            mode="inline"
                            selectedKeys={[getActiveKey()]}
                            style={{ height: '100%', borderRight: 0 }}
                            items={settingsMenuItems.map(item => ({
                                key: item.key,
                                icon: item.icon,
                                label: item.label,
                                onClick: () => handleSettingsNavigate(item.key),
                            }))}
                        />
                    </Sider>
                    <Content style={{ padding: 24, minHeight: 280 }}>
                        <Outlet />
                    </Content>
                </Layout>
            </Layout>
        </Layout>
    );
}
