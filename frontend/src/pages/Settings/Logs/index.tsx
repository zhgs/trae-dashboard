import { useEffect, useState } from 'react';
import {
    Card,
    Table,
    Button,
    Space,
    Select,
    Tag,
    message,
    Spin,
    Descriptions,
    Divider,
    Empty,
    Popconfirm,
} from 'antd';
import {
    ReloadOutlined,
    DeleteOutlined,
    DownloadOutlined,
    InfoCircleOutlined,
    CheckCircleOutlined,
    WarningOutlined,
    CloseCircleOutlined,
} from '@ant-design/icons';
import { logsApi, LogQueryParams } from '@/services/api';
import { LogEntry, LogLevel } from '@/types';

const { Option } = Select;

const levelColors: Record<LogLevel, string> = {
    debug: 'default',
    info: 'blue',
    warn: 'orange',
    error: 'red',
};

const levelIcons: Record<LogLevel, React.ReactNode> = {
    debug: <InfoCircleOutlined />,
    info: <InfoCircleOutlined style={{ color: '#1890ff' }} />,
    warn: <WarningOutlined style={{ color: '#faad14' }} />,
    error: <CloseCircleOutlined style={{ color: '#f5222d' }} />,
};

export default function LogsPage() {
    const [loading, setLoading] = useState(false);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [stats, setStats] = useState<{
        total: number;
        byLevel: Record<LogLevel, number>;
        byModule: Record<string, number>;
        today: number;
        thisWeek: number;
    } | null>(null);
    const [filters, setFilters] = useState<LogQueryParams>({
        level: undefined,
        module: undefined,
        page: 1,
        pageSize: 50,
    });
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 50,
        total: 0,
    });

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const response = await logsApi.getLogs(filters);
            if (response.success) {
                setLogs(response.data.data);
                setPagination(prev => ({
                    ...prev,
                    total: response.data.total,
                    current: response.data.page,
                    pageSize: response.data.pageSize,
                }));
            }
        } catch (error: any) {
            message.error(error.message || '获取日志失败');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await logsApi.getStats();
            if (response.success) {
                setStats(response.data);
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    };

    useEffect(() => {
        fetchLogs();
        fetchStats();
    }, [filters]);

    const handleClearLogs = async () => {
        try {
            const response = await logsApi.clear();
            if (response.success) {
                message.success(`已清除 ${response.data.deleted} 条日志`);
                fetchLogs();
                fetchStats();
            }
        } catch (error: any) {
            message.error(error.message || '清除日志失败');
        }
    };

    const handleExportLogs = async () => {
        try {
            const response = await logsApi.export('json');
            if (response.success) {
                const blob = new Blob([response.data.content], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `trae-logs-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
                message.success('导出成功');
            }
        } catch (error: any) {
            message.error(error.message || '导出失败');
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleString('zh-CN');
    };

    const columns = [
        {
            title: '时间',
            dataIndex: 'timestamp',
            key: 'timestamp',
            width: 180,
            render: (time: number) => formatDate(time),
        },
        {
            title: '级别',
            dataIndex: 'level',
            key: 'level',
            width: 100,
            render: (level: LogLevel) => (
                <Tag color={levelColors[level]}>
                    {levelIcons[level]} {level.toUpperCase()}
                </Tag>
            ),
        },
        {
            title: '模块',
            dataIndex: 'module',
            key: 'module',
            width: 120,
            render: (module: string) => <code>{module}</code>,
        },
        {
            title: '消息',
            dataIndex: 'message',
            key: 'message',
            ellipsis: true,
        },
        {
            title: '详情',
            dataIndex: 'data',
            key: 'data',
            width: 100,
            render: (data: any) => {
                if (!data || Object.keys(data).length === 0) return '-';
                return (
                    <Tag>
                        <pre style={{ margin: 0, fontSize: 10, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {JSON.stringify(data)}
                        </pre>
                    </Tag>
                );
            },
        },
    ];

    return (
        <div>
            <Card
                title="日志统计"
                size="small"
                style={{ marginBottom: 16 }}
                extra={
                    <Button icon={<ReloadOutlined />} onClick={fetchStats}>
                        刷新
                    </Button>
                }
            >
                <Descriptions size="small" column={4}>
                    <Descriptions.Item label="总日志数">
                        <strong>{stats?.total || 0}</strong>
                    </Descriptions.Item>
                    <Descriptions.Item label="今日">
                        <Tag color="blue">{stats?.today || 0}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="本周">
                        <Tag color="green">{stats?.thisWeek || 0}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="错误数">
                        <Tag color="red">{stats?.byLevel?.error || 0}</Tag>
                    </Descriptions.Item>
                </Descriptions>

                {stats && (
                    <div style={{ marginTop: 16 }}>
                        <span style={{ marginRight: 16 }}>级别分布：</span>
                        {(['debug', 'info', 'warn', 'error'] as LogLevel[]).map(level => (
                            <Tag key={level} color={levelColors[level]} style={{ marginRight: 8 }}>
                                {level.toUpperCase()}: {stats.byLevel[level]}
                            </Tag>
                        ))}
                    </div>
                )}
            </Card>

            <Divider />

            <Card
                title="日志筛选"
                size="small"
                style={{ marginBottom: 16 }}
                extra={
                    <Space>
                        <Button icon={<DownloadOutlined />} onClick={handleExportLogs}>
                            导出日志
                        </Button>
                        <Popconfirm
                            title="确定要清除所有日志吗？"
                            onConfirm={handleClearLogs}
                            okText="确定"
                            cancelText="取消"
                        >
                            <Button danger icon={<DeleteOutlined />}>
                                清除日志
                            </Button>
                        </Popconfirm>
                    </Space>
                }
            >
                <Space size="middle" wrap>
                    <Select
                        placeholder="日志级别"
                        allowClear
                        style={{ width: 150 }}
                        value={filters.level}
                        onChange={(value) => {
                            setFilters(prev => ({ ...prev, level: value, page: 1 }));
                        }}
                    >
                        <Option value="debug">Debug</Option>
                        <Option value="info">Info</Option>
                        <Option value="warn">Warning</Option>
                        <Option value="error">Error</Option>
                    </Select>

                    {stats && Object.keys(stats.byModule).length > 0 && (
                        <Select
                            placeholder="模块筛选"
                            allowClear
                            style={{ width: 200 }}
                            value={filters.module}
                            onChange={(value) => {
                                setFilters(prev => ({ ...prev, module: value, page: 1 }));
                            }}
                        >
                            {Object.keys(stats.byModule).map(module => (
                                <Option key={module} value={module}>
                                    {module} ({stats.byModule[module]})
                                </Option>
                            ))}
                        </Select>
                    )}

                    <Button
                        type="primary"
                        icon={<ReloadOutlined />}
                        onClick={fetchLogs}
                        loading={loading}
                    >
                        查询
                    </Button>
                </Space>
            </Card>

            <Divider />

            <Card
                title={`日志列表 (${pagination.total} 条)`}
                size="small"
            >
                <Spin spinning={loading}>
                    <Table
                        columns={columns}
                        dataSource={logs}
                        rowKey="id"
                        pagination={{
                            current: pagination.current,
                            pageSize: pagination.pageSize,
                            total: pagination.total,
                            showSizeChanger: true,
                            showQuickJumper: true,
                            showTotal: (total) => `共 ${total} 条`,
                            onChange: (page, pageSize) => {
                                setFilters(prev => ({ ...prev, page, pageSize }));
                            },
                        }}
                        scroll={{ x: 800 }}
                        locale={{
                            emptyText: (
                                <Empty
                                    description="暂无日志记录"
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                />
                            ),
                        }}
                    />
                </Spin>
            </Card>
        </div>
    );
}
