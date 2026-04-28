import { useEffect, useState } from 'react';
import {
    Card,
    Button,
    Space,
    Table,
    Tag,
    Popconfirm,
    message,
    Spin,
    Modal,
    Input,
    Descriptions,
    Divider,
    Empty,
} from 'antd';
import {
    DatabaseOutlined,
    PlusOutlined,
    RollbackOutlined,
    DeleteOutlined,
    ReloadOutlined,
    WarningOutlined,
} from '@ant-design/icons';
import { backupApi } from '@/services/api';

interface BackupItem {
    id: string;
    name: string;
    file_path: string;
    size: number;
    description?: string;
    created_at: number;
}

export default function BackupPage() {
    const [loading, setLoading] = useState(false);
    const [backups, setBackups] = useState<BackupItem[]>([]);
    const [createModalVisible, setCreateModalVisible] = useState(false);
    const [resetModalVisible, setResetModalVisible] = useState(false);
    const [newBackupName, setNewBackupName] = useState('');
    const [newBackupDesc, setNewBackupDesc] = useState('');

    const fetchBackups = async () => {
        setLoading(true);
        try {
            const response = await backupApi.list();
            if (response.success) {
                setBackups(response.data.backups);
            }
        } catch (error: any) {
            message.error(error.message || '获取备份列表失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBackups();
    }, []);

    const handleCreateBackup = async () => {
        try {
            const response = await backupApi.create(
                newBackupName || `backup-${new Date().toISOString().slice(0, 10)}`,
                newBackupDesc
            );
            if (response.success) {
                message.success('备份创建成功');
                setCreateModalVisible(false);
                setNewBackupName('');
                setNewBackupDesc('');
                fetchBackups();
            } else {
                message.error(response.error?.message || '创建备份失败');
            }
        } catch (error: any) {
            message.error(error.message || '创建备份失败');
        }
    };

    const handleRestore = async (backupId: string) => {
        try {
            const response = await backupApi.restore(backupId, true);
            if (response.success) {
                message.success('恢复成功，请刷新页面');
                fetchBackups();
            } else {
                message.error(response.error?.message || '恢复失败');
            }
        } catch (error: any) {
            message.error(error.message || '恢复失败');
        }
    };

    const handleDelete = async (backupId: string) => {
        try {
            const response = await backupApi.delete(backupId);
            if (response.success) {
                message.success('备份已删除');
                fetchBackups();
            } else {
                message.error(response.error?.message || '删除失败');
            }
        } catch (error: any) {
            message.error(error.message || '删除失败');
        }
    };

    const handleReset = async () => {
        try {
            const response = await backupApi.reset(true, true);
            if (response.success) {
                message.success('已重置，请刷新页面');
                setResetModalVisible(false);
                fetchBackups();
            } else {
                message.error(response.error?.message || '重置失败');
            }
        } catch (error: any) {
            message.error(error.message || '重置失败');
        }
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleString('zh-CN');
    };

    const columns = [
        {
            title: '名称',
            dataIndex: 'name',
            key: 'name',
            render: (text: string) => <strong>{text}</strong>,
        },
        {
            title: '大小',
            dataIndex: 'size',
            key: 'size',
            render: (size: number) => formatSize(size),
        },
        {
            title: '创建时间',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (time: number) => formatDate(time),
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
            render: (desc?: string) => desc || '-',
        },
        {
            title: '操作',
            key: 'action',
            render: (_: any, record: BackupItem) => (
                <Space>
                    <Popconfirm
                        title="确定要恢复此备份吗？这将覆盖当前所有数据。"
                        onConfirm={() => handleRestore(record.id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button size="small" icon={<RollbackOutlined />}>
                            恢复
                        </Button>
                    </Popconfirm>
                    <Popconfirm
                        title="确定要删除此备份吗？"
                        onConfirm={() => handleDelete(record.id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button size="small" danger icon={<DeleteOutlined />}>
                            删除
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <Card
                title="备份管理"
                size="small"
                extra={
                    <Space>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setCreateModalVisible(true)}
                        >
                            新建备份
                        </Button>
                        <Button
                            danger
                            icon={<WarningOutlined />}
                            onClick={() => setResetModalVisible(true)}
                        >
                            重置数据
                        </Button>
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={fetchBackups}
                            loading={loading}
                        >
                            刷新
                        </Button>
                    </Space>
                }
            >
                <Spin spinning={loading}>
                    <Table
                        columns={columns}
                        dataSource={backups}
                        rowKey="id"
                        pagination={{
                            pageSize: 10,
                            showSizeChanger: true,
                            showTotal: (total) => `共 ${total} 个备份`,
                        }}
                        locale={{
                            emptyText: (
                                <Empty
                                    description="暂无备份"
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                >
                                    <Button
                                        type="primary"
                                        icon={<PlusOutlined />}
                                        onClick={() => setCreateModalVisible(true)}
                                    >
                                        创建第一个备份
                                    </Button>
                                </Empty>
                            )
                        }}
                    />
                </Spin>
            </Card>

            <Divider />

            <Card title="备份说明" size="small">
                <Descriptions size="small" column={1}>
                    <Descriptions.Item label="备份内容">
                        包含所有已解析的会话数据、消息内容、标签、收藏状态等
                    </Descriptions.Item>
                    <Descriptions.Item label="恢复操作">
                        恢复会覆盖当前所有数据，建议在恢复前先创建新备份
                    </Descriptions.Item>
                    <Descriptions.Item label="重置操作">
                        清空所有已解析的数据，回到初始状态。会自动创建一个重置前的备份
                    </Descriptions.Item>
                </Descriptions>
            </Card>

            <Modal
                title="新建备份"
                open={createModalVisible}
                onOk={handleCreateBackup}
                onCancel={() => setCreateModalVisible(false)}
                okText="创建"
                cancelText="取消"
            >
                <div style={{ marginTop: 16 }}>
                    <div style={{ marginBottom: 16 }}>
                        <label style={{ display: 'block', marginBottom: 4 }}>备份名称</label>
                        <Input
                            placeholder="留空将自动生成"
                            value={newBackupName}
                            onChange={(e) => setNewBackupName(e.target.value)}
                            prefix={<DatabaseOutlined />}
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: 4 }}>描述（可选）</label>
                        <Input.TextArea
                            placeholder="输入备份描述信息"
                            value={newBackupDesc}
                            onChange={(e) => setNewBackupDesc(e.target.value)}
                            rows={3}
                        />
                    </div>
                </div>
            </Modal>

            <Modal
                title={<Space><WarningOutlined style={{ color: '#faad14' }} /> 确认重置</Space>}
                open={resetModalVisible}
                onOk={handleReset}
                onCancel={() => setResetModalVisible(false)}
                okText="确认重置"
                okButtonProps={{ danger: true }}
                cancelText="取消"
            >
                <div style={{ marginTop: 16, color: '#666' }}>
                    <p>此操作将：</p>
                    <ul>
                        <li>先自动创建一个当前数据的备份</li>
                        <li>清空所有已解析的会话数据</li>
                        <li>重置数据库到初始状态</li>
                    </ul>
                    <p style={{ marginTop: 16, color: '#f5222d' }}>
                        <strong>警告：此操作不可撤销（但可以从自动创建的备份恢复）</strong>
                    </p>
                </div>
            </Modal>
        </div>
    );
}
