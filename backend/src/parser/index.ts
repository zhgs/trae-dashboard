import { DbReader } from './dbReader';
import { ItemTableParser } from './itemTableParser';
import {
    ParsedConversation,
    WorkspaceInfo,
    RawItemTableRow
} from './types';
import { Logger } from '../logger';

export interface ParseProgress {
    current: number;
    total: number;
    currentKey: string;
}

export class StateDbParser {
    private dbReader: DbReader | null = null;
    private itemParser: ItemTableParser;
    private dbPath: string;
    private logger: Logger | null = null;

    constructor(dbPath: string) {
        this.dbPath = dbPath;
        this.itemParser = new ItemTableParser();
    }

    setLogger(logger: Logger): void {
        this.logger = logger;
        this.itemParser.setLogger(logger);
    }

    async openReadonly(): Promise<void> {
        this.dbReader = new DbReader(this.dbPath);
        if (this.logger) {
            this.dbReader.setLogger(this.logger);
        }
        await this.dbReader.openReadonly();
    }

    close(): void {
        if (this.dbReader) {
            this.dbReader.close();
            this.dbReader = null;
        }
    }

    async getAllKeys(): Promise<string[]> {
        if (!this.dbReader) {
            throw new Error('Database not opened');
        }
        return this.dbReader.getAllKeys();
    }

    async getChatKeys(): Promise<string[]> {
        if (!this.dbReader) {
            throw new Error('Database not opened');
        }
        return this.dbReader.getChatKeys();
    }

    isValidChatKey(key: string): boolean {
        if (!this.dbReader) {
            const reader = new DbReader('');
            return reader.isValidChatKey(key);
        }
        return this.dbReader.isValidChatKey(key);
    }

    async parseKeyValue(
        key: string,
        workspaceInfo: WorkspaceInfo
    ): Promise<ParsedConversation | null> {
        if (!this.dbReader) {
            throw new Error('Database not opened');
        }

        const item = await this.dbReader.getItem(key);
        if (!item) {
            this.logger?.warn('parser', 'Item not found for key', { key });
            return null;
        }

        return this.itemParser.parseKeyValue(item.key, item.value, workspaceInfo);
    }

    async parseAll(
        workspaceInfo: WorkspaceInfo,
        options?: {
            onProgress?: (progress: ParseProgress) => void;
            keys?: string[];
        }
    ): Promise<{
        conversations: ParsedConversation[];
        errors: { key: string; error: string }[];
    }> {
        if (!this.dbReader) {
            throw new Error('Database not opened');
        }

        let keys: string[] = [];

        if (options?.keys && options.keys.length > 0) {
            keys = options.keys;
        } else {
            const chatKeys = await this.getChatKeys();
            if (chatKeys.length > 0) {
                keys = chatKeys;
            } else {
                const allKeys = await this.getAllKeys();
                const validKeys: string[] = [];
                for (const key of allKeys) {
                    try {
                        const item = await this.dbReader!.getItem(key);
                        if (item && this.dbReader!.validateJSON(item.value)) {
                            validKeys.push(key);
                        }
                    } catch {
                        // Ignore
                    }
                }
                keys = validKeys;
            }
        }

        this.logger?.info('parser', 'Parsing workspace', {
            workspaceId: workspaceInfo.workspaceId,
            keysFound: keys.length,
        });

        const items: RawItemTableRow[] = [];
        for (const key of keys) {
            const item = await this.dbReader.getItem(key);
            if (item) {
                items.push(item);
            }
        }

        // 检查是否有 solo 任务格式的数据
        const soloTasksItem = items.find(item => this.itemParser.isSoloTasksKey(item.key));
        const soloTaskDetailItems = items.filter(item => this.itemParser.isSoloTaskDetailKey(item.key));
        const aiConversationItems = items.filter(item => this.itemParser.isAiConversationKey(item.key));

        if (soloTasksItem || soloTaskDetailItems.length > 0 || aiConversationItems.length > 0) {
            this.logger?.info('parser', 'Found solo task format data');

            const conversations: ParsedConversation[] = [];

            // 1. 解析 solo.tasks 获取所有任务ID列表
            if (soloTasksItem) {
                this.logger?.info('parser', 'Found solo.tasks, parsing task list');
                const { taskIds } = this.itemParser.parseSoloTasks(soloTasksItem.value, workspaceInfo);

                // 对于每个 taskId，查找对应的 ai.solo.task:{taskId}
                for (const taskId of taskIds) {
                    const taskKey = `ai.solo.task:${taskId}`;
                    const taskItem = items.find(item => item.key === taskKey);

                    if (taskItem) {
                        const conv = this.itemParser.parseSoloTaskDetail(
                            taskItem.value,
                            workspaceInfo,
                            taskItem.key
                        );
                        if (conv) {
                            conversations.push(conv);
                        }
                    } else {
                        this.logger?.warn('parser', 'Task detail not found for taskId', { taskId });
                    }
                }
            }

            // 2. 解析所有 ai.solo.task: 格式的数据（即使没有 solo.tasks）
            for (const item of soloTaskDetailItems) {
                // 检查是否已经通过 solo.tasks 解析过
                const taskId = this.itemParser.extractTaskIdFromSoloKey(item.key);
                const alreadyParsed = taskId && conversations.some(c => c.conversationId === taskId);

                if (!alreadyParsed) {
                    const conv = this.itemParser.parseSoloTaskDetail(
                        item.value,
                        workspaceInfo,
                        item.key
                    );
                    if (conv) {
                        conversations.push(conv);
                    }
                }
            }

            // 3. 解析所有 ai.conversation: 格式的数据
            for (const item of aiConversationItems) {
                // 使用现有的 parseKeyValue 方法（因为 ai.conversation 结构应该兼容）
                const conv = this.itemParser.parseKeyValue(item.key, item.value, workspaceInfo);
                if (conv) {
                    conversations.push(conv);
                }
            }

            this.logger?.info('parser', 'Parsed solo task conversations', {
                count: conversations.length
            });

            // 也尝试解析其他格式的数据
            const otherItems = items.filter(item =>
                !this.itemParser.isSoloTasksKey(item.key) &&
                !this.itemParser.isSoloTaskDetailKey(item.key) &&
                !this.itemParser.isAiConversationKey(item.key) &&
                !this.itemParser.isIcubeAgentStorageKey(item.key) &&
                !this.itemParser.isSessionAgentMapKey(item.key) &&
                !this.itemParser.isInputHistoryKey(item.key)
            );

            const otherResult = await this.itemParser.parseAll(workspaceInfo, otherItems, {
                onProgress: options?.onProgress ?
                    (current, total) => options.onProgress!({
                        current,
                        total,
                        currentKey: otherItems[current - 1]?.key || ''
                    }) :
                    undefined,
            });

            return {
                conversations: [...conversations, ...otherResult.conversations],
                errors: otherResult.errors
            };
        }

        // 检查是否有 icube-agent-storage 格式的数据
        const icubeStorageItem = items.find(item => this.itemParser.isIcubeAgentStorageKey(item.key));
        if (icubeStorageItem) {
            this.logger?.info('parser', 'Found icube-agent-storage format, using special parser');

            // 获取 session agent map
            const sessionAgentMapItem = items.find(item => this.itemParser.isSessionAgentMapKey(item.key));
            let sessionAgentMap: Record<string, string> = {};
            if (sessionAgentMapItem) {
                try {
                    sessionAgentMap = JSON.parse(sessionAgentMapItem.value);
                } catch (e) {
                    this.logger?.warn('parser', 'Failed to parse session agent map', { error: e });
                }
            }

            // 获取 input history
            const inputHistoryItem = items.find(item => this.itemParser.isInputHistoryKey(item.key));
            let inputHistory: any[] = [];
            if (inputHistoryItem) {
                try {
                    inputHistory = JSON.parse(inputHistoryItem.value);
                } catch (e) {
                    this.logger?.warn('parser', 'Failed to parse input history', { error: e });
                }
            }

            // 使用特殊解析器
            const icubeConversations = this.itemParser.parseIcubeAgentStorage(
                icubeStorageItem.value,
                workspaceInfo,
                sessionAgentMap,
                inputHistory
            );

            this.logger?.info('parser', 'Parsed icube-agent-storage conversations', {
                count: icubeConversations.length
            });

            // 也尝试解析其他格式的数据
            const otherItems = items.filter(item =>
                !this.itemParser.isIcubeAgentStorageKey(item.key) &&
                !this.itemParser.isSessionAgentMapKey(item.key) &&
                !this.itemParser.isInputHistoryKey(item.key)
            );

            const otherResult = await this.itemParser.parseAll(workspaceInfo, otherItems, {
                onProgress: options?.onProgress ?
                    (current, total) => options.onProgress!({
                        current,
                        total,
                        currentKey: otherItems[current - 1]?.key || ''
                    }) :
                    undefined,
            });

            return {
                conversations: [...icubeConversations, ...otherResult.conversations],
                errors: otherResult.errors
            };
        }

        // 使用普通解析器
        return this.itemParser.parseAll(workspaceInfo, items, {
            onProgress: options?.onProgress ?
                (current, total) => options.onProgress!({
                    current,
                    total,
                    currentKey: items[current - 1]?.key || ''
                }) :
                undefined,
        });
    }

    validateJSON(jsonStr: string): boolean {
        try {
            JSON.parse(jsonStr);
            return true;
        } catch {
            return false;
        }
    }
}
