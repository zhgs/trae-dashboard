import { useEffect, useState } from 'react';
import { Card, Table, Button, Input, Space, Tag, Popconfirm, message, Spin, Descriptions, Divider } from 'antd';
import {
    PlusOutlined,
    DeleteOutlined,
    SyncOutlined,
    FolderOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
} from '@ant-design/icons';
import { configApi } from '@/services/api';
import { AppConfig, PathConfig } from '@/types';

const { TextArea } = Input;

export default function PathManager() {
    const [loading, setLoading] = useState(false);
    const [config, setConfig] = useState<AppConfig | null>(null);
    const [newPath, setNewPath] = useState('');

    const fetchConfig = async () => {
        setLoading(true);
        try {
            const response = await configApi.getConfig();
            if (response.success) {
                setConfig(response.data);
            } else {
                message.error(response.error?.message || '获取配置失败');
            }
        } catch (error: any) {
            message.error(error.message || '获取配置失败');
        } finally {
            setLoading(false);
        }
    };

    const fetchDefaultPaths = async () => {
        try {
            await configApi.getDefaultPaths();
        } catch (error) {
            console.error('Failed to fetch default paths:', error);
        }
    };

    useEffect(() => {
        fetchConfig();
        fetchDefaultPaths();
    }, []);

    const handleAddPath = async () => {
        if (!newPath.trim()) {
            message.warning('请输入路径');
            return;
        }

        try {
            const response = await configApi.addPath(newPath.trim());
            if (response.success) {
                message.success('路径添加成功');
                setNewPath('');
                fetchConfig();
            } else {
                message.error(response.error?.message || '添加路径失败');
            }
        } catch (error: any) {
            message.error(error.message || '添加路径失败');
        }
    };

    const handleRemovePath = async (pathId: string) => {
        try {
            const response = await configApi.removePath(pathId);
            if (response.success) {
                message.success('路径已移除');
                fetchConfig();
            } else {
                message.error(response.error?.message || '移除路径失败');
            }
        } catch (error: any) {
            message.error(error.message || '移除路径失败');
        }
    };

    const handleTogglePath = async (pathId: string, enabled: boolean) => {
        try {
            const response = await configApi.togglePath(pathId, enabled);
            if (response.success) {
                message.success(enabled ? '已启用' : '已禁用');
                fetchConfig();
            } else {
                message.error(response.error?.message || '操作失败');
            }
        } catch (error: any) {
            message.error(error.message || '操作失败');
        }
    };

    const handleValidatePath = async (path: string) => {
        try {
            const response = await configApi.validatePath(path);
            if (response.success) {
                const result = response.data;
                if (result.valid) {
                    message.success('路径有效');
                } else {
                    message.error(`路径无效: ${result.error}`);
                }
            }
        } catch (error: any) {
            message.error(error.message || '验证失败');
        }
    };

    const columns = [
        {
            title: '路径',
            dataIndex: 'path',
            key: 'path',
            ellipsis: true,
            render: (text: string) => <code>{text}</code>,
        },
        {
            title: '类型',
            dataIndex: 'type',
            key: 'type',
            render: (type: string) => (
                <Tag color={type === 'default' ? 'blue' : 'default'}>
                    {type === 'default' ? '默认' : '自定义'}
                </Tag>
            ),
        },
        {
            title: '状态',
            dataIndex: 'enabled',
            key: 'enabled',
            render: (enabled: boolean) => (
                <Tag color={enabled ? 'green' : 'default'}>
                    {enabled ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
                    {' '}{enabled ? '已启用' : '已禁用'}
                </Tag>
            ),
        },
        {
            title: '操作',
            key: 'action',
            render: (_: any, record: PathConfig) => (
                <Space>
                    <Button
                        size="small"
                        onClick={() => handleTogglePath(record.id, !record.enabled)}
                    >
                        {record.enabled ? '禁用' : '启用'}
                    </Button>
                    <Button
                        size="small"
                        onClick={() => handleValidatePath(record.path)}
                    >
                        验证
                    </Button>
                    <Popconfirm
                        title="确定要移除这个路径吗？"
                        onConfirm={() => handleRemovePath(record.id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button size="small" danger>
                            移除
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <Card title="当前配置" size="small" style={{ marginBottom: 16 }}>
                <Descriptions size="small" column={2}>
                    <Descriptions.Item label="监听设置">
                        {config?.watcher.enabled ? <Tag color="green">已启用</Tag> : <Tag>已禁用</Tag>}
                    </Descriptions.Item>
                    <Descriptions.Item label="轮询间隔">
                        {config?.watcher.pollingInterval} ms
                    </Descriptions.Item>
                    <Descriptions.Item label="版本">
                        {config?.version}
                    </Descriptions.Item>
                    <Descriptions.Item label="最后更新">
                        {config?.updatedAt ? new Date(config.updatedAt).toLocaleString() : '-'}
                    </Descriptions.Item>
                </Descriptions>
            </Card>

            <Divider />

            <Card
                title="添加路径"
                size="small"
                style={{ marginBottom: 16 }}
            >
                <Space.Compact style={{ width: '100%' }}>
                    <TextArea
                        placeholder="请输入 Trae 工作区路径（例如：/Users/username/Library/Application Support/Trae/User/globalStorage/state.vscdb 或父目录）"
                        value={newPath}
                        onChange={(e) => setNewPath(e.target.value)}
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        style={{ width: 'calc(100% - 100px)' }}
                    />
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleAddPath}
                        style={{ height: 'auto', minHeight: 66 }}
                    >
                        添加
                    </Button>
                </Space.Compact>
                <p style={{ color: '#666', fontSize: 12, marginTop: 8 }}>
                    提示：可以是 state.vscdb 文件的完整路径，也可以是包含该文件的父目录，系统会自动查找。
                </p>
            </Card>

            <Divider />

            <Card
                title="已配置的路径列表"
                size="small"
                extra={
                    <Button icon={<SyncOutlined />} onClick={fetchConfig} loading={loading}>
                        刷新
                    </Button>
                }
            >
                <Spin spinning={loading}>
                    <Table
                        columns={columns}
                        dataSource={config?.paths || []}
                        rowKey="id"
                        pagination={false}
                        locale={{ emptyText: '暂无配置的路径，请添加路径' }}
                    />
                </Spin>
            </Card>
        </div>
    );
}
