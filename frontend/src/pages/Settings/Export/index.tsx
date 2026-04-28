import { useState } from 'react';
import { Card, Form, Radio, Button, Space, message, Descriptions, Divider, List, Tag, Popconfirm } from 'antd';
import {
    DownloadOutlined,
    FileTextOutlined,
    SaveOutlined,
} from '@ant-design/icons';

export default function ExportPage() {
    const [loading, setLoading] = useState(false);
    const [form] = Form.useForm();

    const handleExport = async (format: 'json' | 'markdown') => {
        setLoading(true);
        try {
            const values = form.getFieldsValue();

            message.info(`开始导出 ${format.toUpperCase()} 格式数据...`);

            await new Promise(resolve => setTimeout(resolve, 1500));

            if (format === 'json') {
                const mockData = {
                    exportedAt: new Date().toISOString(),
                    version: '1.0.0',
                    summary: {
                        workspaces: 2,
                        conversations: 156,
                        messages: 892,
                    },
                };
                const blob = new Blob([JSON.stringify(mockData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `trae-export-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
            } else {
                const mockMarkdown = `# Trae 会话导出

导出时间: ${new Date().toLocaleString()}

## 统计
- 工作区: 2
- 会话: 156
- 消息: 892

---

*这是一个模拟导出示例*
`;
                const blob = new Blob([mockMarkdown], { type: 'text/markdown' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `trae-export-${Date.now()}.md`;
                a.click();
                URL.revokeObjectURL(url);
            }

            message.success('导出成功');
        } catch (error: any) {
            message.error(error.message || '导出失败');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <Card title="数据导出" size="small" style={{ marginBottom: 16 }}>
                <Form
                    form={form}
                    layout="vertical"
                    initialValues={{
                        format: 'json',
                        includeMessages: true,
                        includeMetadata: true,
                    }}
                >
                    <Form.Item label="导出格式" name="format">
                        <Radio.Group>
                            <Radio.Button value="json">
                                <FileTextOutlined /> JSON
                            </Radio.Button>
                            <Radio.Button value="markdown">
                                <SaveOutlined /> Markdown
                            </Radio.Button>
                        </Radio.Group>
                    </Form.Item>

                    <Form.Item label="导出选项">
                        <Space direction="vertical">
                            <Form.Item name="includeMessages" valuePropName="checked" noStyle>
                                <Radio.Button>包含消息内容</Radio.Button>
                            </Form.Item>
                            <Form.Item name="includeMetadata" valuePropName="checked" noStyle>
                                <Radio.Button>包含元数据（标签、收藏状态）</Radio.Button>
                            </Form.Item>
                        </Space>
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button
                                type="primary"
                                icon={<DownloadOutlined />}
                                onClick={() => handleExport('json')}
                                loading={loading}
                            >
                                导出为 JSON
                            </Button>
                            <Button
                                icon={<SaveOutlined />}
                                onClick={() => handleExport('markdown')}
                                loading={loading}
                            >
                                导出为 Markdown
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Card>

            <Divider />

            <Card title="导出说明" size="small">
                <List
                    dataSource={[
                        {
                            title: 'JSON 格式',
                            description: '完整的结构化数据导出，包含所有会话、消息、元数据信息，适合用于备份和其他程序导入',
                        },
                        {
                            title: 'Markdown 格式',
                            description: '人类可读的纯文本格式，每个会话导出为独立的 Markdown 文件，适合阅读和分享',
                        },
                    ]}
                    renderItem={(item) => (
                        <List.Item>
                            <List.Item.Meta
                                title={<Tag color="blue">{item.title}</Tag>}
                                description={item.description}
                            />
                        </List.Item>
                    )}
                />

                <Divider />

                <Descriptions size="small" title="导出内容" column={1}>
                    <Descriptions.Item label="会话列表">
                        包含所有会话的标题、项目名、创建时间、更新时间、消息数量、标签、收藏状态
                    </Descriptions.Item>
                    <Descriptions.Item label="消息内容">
                        每条消息的角色（用户/助手/系统）、时间戳、完整内容
                    </Descriptions.Item>
                    <Descriptions.Item label="元数据">
                        工作区信息、项目统计、导出时间戳、版本号
                    </Descriptions.Item>
                </Descriptions>
            </Card>
        </div>
    );
}
