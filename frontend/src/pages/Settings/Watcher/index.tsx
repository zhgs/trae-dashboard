import { useEffect, useState } from 'react';
import { Card, Form, Switch, InputNumber, Button, Space, message, Descriptions, Divider, List, Tag, Spin } from 'antd';
import {
    PlayCircleOutlined,
    PauseCircleOutlined,
    EyeOutlined,
    BellOutlined,
} from '@ant-design/icons';
import { useAppStore } from '@/store';
import { configApi } from '@/services/api';
import { WatcherConfig } from '@/types';

export default function WatcherSettings() {
    const { isWatching, watchedPaths, toggleWatcher } = useAppStore();
    const [loading, setLoading] = useState(false);
    const [watcherConfig, setWatcherConfig] = useState<WatcherConfig | null>(null);
    const [form] = Form.useForm();

    const fetchConfig = async () => {
        setLoading(true);
        try {
            const response = await configApi.getConfig();
            if (response.success) {
                setWatcherConfig(response.data.watcher);
                form.setFieldsValue({
                    watcherEnabled: response.data.watcher.enabled,
                    watcherPollingInterval: response.data.watcher.pollingInterval,
                });
            }
        } catch (error: any) {
            message.error(error.message || '获取配置失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConfig();
    }, []);

    const handleValuesChange = async (changedValues: any, allValues: any) => {
        try {
            const currentConfig = watcherConfig || {
                enabled: false,
                usePolling: false,
                pollingInterval: 5000,
            };

            const updates = {
                watcher: {
                    ...currentConfig,
                    enabled: allValues.watcherEnabled,
                    pollingInterval: allValues.watcherPollingInterval,
                    usePolling: currentConfig.usePolling,
                },
            };

            const response = await configApi.updateConfig(updates);
            if (response.success) {
                message.success('设置已保存');
                setWatcherConfig(response.data.watcher);
            } else {
                message.error(response.error?.message || '保存失败');
            }
        } catch (error: any) {
            message.error(error.message || '保存失败');
        }
    };

    const handleStartWatcher = () => {
        toggleWatcher(true);
        message.success('监听已启动');
    };

    const handleStopWatcher = () => {
        toggleWatcher(false);
        message.success('监听已停止');
    };

    return (
        <div>
            <Card
                title="监听状态"
                size="small"
                style={{ marginBottom: 16 }}
                extra={
                    <Space>
                        {isWatching ? (
                            <Button
                                type="primary"
                                danger
                                icon={<PauseCircleOutlined />}
                                onClick={handleStopWatcher}
                            >
                                停止监听
                            </Button>
                        ) : (
                            <Button
                                type="primary"
                                icon={<PlayCircleOutlined />}
                                onClick={handleStartWatcher}
                            >
                                启动监听
                            </Button>
                        )}
                    </Space>
                }
            >
                <Descriptions size="small" column={2}>
                    <Descriptions.Item label="监听状态">
                        {isWatching ? (
                            <Tag color="green"><BellOutlined /> 监听中</Tag>
                        ) : (
                            <Tag color="default"><EyeOutlined /> 未监听</Tag>
                        )}
                    </Descriptions.Item>
                    <Descriptions.Item label="监听的路径数">
                        {watchedPaths.length}
                    </Descriptions.Item>
                </Descriptions>

                {watchedPaths.length > 0 && (
                    <div>
                        <Divider />
                        <List
                            size="small"
                            header={<span style={{ fontWeight: 'bold' }}>正在监听的路径：</span>}
                            dataSource={watchedPaths}
                            renderItem={(item) => (
                                <List.Item>
                                    <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: 2 }}>
                                        {item}
                                    </code>
                                </List.Item>
                            )}
                        />
                    </div>
                )}
            </Card>

            <Divider />

            <Card title="监听设置" size="small">
                <Spin spinning={loading}>
                    <Form
                        form={form}
                        layout="vertical"
                        onValuesChange={handleValuesChange}
                        initialValues={{
                            watcherEnabled: false,
                            watcherPollingInterval: 5000,
                        }}
                    >
                        <Form.Item label="启用监听" name="watcherEnabled" valuePropName="checked">
                            <Switch
                                checkedChildren="开启"
                                unCheckedChildren="关闭"
                            />
                        </Form.Item>

                        <Form.Item
                            label="轮询间隔 (毫秒)"
                            name="watcherPollingInterval"
                            extra="当文件系统监听不可用时，使用轮询方式检测文件变化"
                        >
                            <InputNumber
                                min={1000}
                                max={60000}
                                step={1000}
                                style={{ width: 200 }}
                            />
                        </Form.Item>
                    </Form>
                </Spin>
            </Card>

            <Divider />

            <Card title="说明" size="small" style={{ marginTop: 16 }}>
                <List
                    dataSource={[
                        '文件监听功能会监控已配置路径下的 state.vscdb 文件变化',
                        '当检测到文件变化时，系统会自动解析新的会话数据',
                        '如果文件系统监听不可用，系统会自动降级为轮询模式',
                    ]}
                    renderItem={(item) => <List.Item>• {item}</List.Item>}
                />
            </Card>
        </div>
    );
}
