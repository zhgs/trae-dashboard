import { createHash } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import {
    ParsedConversation,
    Message,
    RawItemTableRow,
    WorkspaceInfo
} from './types';
import { Logger } from '../logger';

interface FieldMapping {
    conversationId: string[];
    title: string[];
    createdAt: string[];
    updatedAt: string[];
    messages: string[];
}

interface MessageFieldMapping {
    role: string[];
    content: string[];
    timestamp: string[];
}

const DEFAULT_FIELD_MAPPING: FieldMapping = {
    conversationId: ['id', 'conversationId', 'chatId', 'key'],
    title: ['title', 'subject', 'topic', 'name'],
    createdAt: ['createdAt', 'createTime', 'timestamp', 'created_at', 'created'],
    updatedAt: ['updatedAt', 'updateTime', 'lastModified', 'updated_at', 'updated'],
    messages: ['messages', 'history', 'turns', 'chatHistory'],
};

const DEFAULT_MESSAGE_MAPPING: MessageFieldMapping = {
    role: ['role', 'type', 'speaker', 'author'],
    content: ['content', 'text', 'message', 'body'],
    timestamp: ['timestamp', 'time', 'createdAt', 'created_at'],
};

interface IcubeSession {
    isCurrent?: boolean;
    sessionId: string;
    messages: any[];
}

interface IcubeAgentStorage {
    list: IcubeSession[];
    currentSessionId?: string;
}

interface InputHistoryItem {
    inputText: string;
    parsedQuery?: any[];
    multiMedia?: any[];
}

interface SoloTaskSummary {
    taskId: string;
    title: string;
    createdAt: number;
    updatedAt: number;
}

interface SoloTasksData {
    tasks: SoloTaskSummary[];
}

interface SoloTaskDetail {
    id: string;
    title: string;
    createdAt: number;
    updatedAt: number;
    messages: Array<{
        role: string;
        content: string;
        timestamp: number;
    }>;
}

export class ItemTableParser {
    private logger: Logger | null = null;
    private fieldMapping: FieldMapping = DEFAULT_FIELD_MAPPING;
    private messageMapping: MessageFieldMapping = DEFAULT_MESSAGE_MAPPING;

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    isIcubeAgentStorageKey(key: string): boolean {
        return key === 'memento/icube-ai-agent-storage';
    }

    isSessionAgentMapKey(key: string): boolean {
        return key === 'icube_session_agent_map';
    }

    isInputHistoryKey(key: string): boolean {
        return key === 'icube-ai-agent-storage-input-history';
    }

    isSoloTasksKey(key: string): boolean {
        return key === 'solo.tasks';
    }

    isSoloTaskDetailKey(key: string): boolean {
        return /^ai\.solo\.task:/.test(key);
    }

    isAiConversationKey(key: string): boolean {
        return /^ai\.conversation:/.test(key);
    }

    extractTaskIdFromSoloKey(key: string): string | null {
        const match = key.match(/^ai\.solo\.task:(.+)$/);
        return match ? match[1] : null;
    }

    extractConvIdFromAiConversationKey(key: string): string | null {
        const match = key.match(/^ai\.conversation:(.+)$/);
        return match ? match[1] : null;
    }

    parseSoloTaskDetail(
        value: string,
        workspaceInfo: WorkspaceInfo,
        rawKey: string
    ): ParsedConversation | null {
        try {
            const data = JSON.parse(value) as SoloTaskDetail;

            if (!data) {
                this.logger?.warn('parser', 'Invalid solo task detail format', { key: rawKey });
                return null;
            }

            const conversationId = data.id || this.extractTaskIdFromSoloKey(rawKey) || uuidv4();

            const messages: Message[] = [];
            if (data.messages && Array.isArray(data.messages)) {
                for (let i = 0; i < data.messages.length; i++) {
                    const msgData = data.messages[i];
                    if (!msgData || typeof msgData !== 'object') continue;

                    const role = this.parseRole(msgData.role);
                    const content = msgData.content || '';
                    const timestamp = msgData.timestamp || Date.now();

                    messages.push({
                        id: uuidv4(),
                        role,
                        content,
                        timestamp,
                        idx: i,
                        metadata: {},
                    });
                }
            }

            const messageCount = messages.length;
            const createdAt = data.createdAt || (messages.length > 0 ? messages[0].timestamp : Date.now());
            const updatedAt = data.updatedAt || (messages.length > 0 ? messages[messages.length - 1].timestamp : createdAt);

            const title = data.title || this.extractTitleFromMessages(messages) || `Solo Task - ${conversationId.substring(0, 8)}`;

            const contentHash = this.generateContentHash({
                key: rawKey,
                title,
                messages: messages.map(m => m.content).join('|'),
            });

            const conversation: ParsedConversation = {
                conversationId,
                workspaceId: workspaceInfo.workspaceId,
                projectName: workspaceInfo.projectName,
                workspacePath: workspaceInfo.path,
                title,
                createdAt,
                updatedAt,
                messageCount,
                messages,
                rawKey,
                rawData: value,
                contentHash,
            };

            this.logger?.info('parser', 'Parsed solo task detail', {
                conversationId,
                title,
                messageCount,
            });

            return conversation;

        } catch (e: any) {
            this.logger?.error('parser', 'Failed to parse solo task detail', {
                key: rawKey,
                error: e.message,
            });
            return null;
        }
    }

    parseSoloTasks(
        value: string,
        workspaceInfo: WorkspaceInfo
    ): { taskIds: string[]; summaries: SoloTaskSummary[] } {
        try {
            const data = JSON.parse(value) as SoloTasksData;

            if (!data || !data.tasks || !Array.isArray(data.tasks)) {
                this.logger?.warn('parser', 'Invalid solo.tasks format');
                return { taskIds: [], summaries: [] };
            }

            this.logger?.info('parser', 'Parsing solo.tasks', {
                taskCount: data.tasks.length,
            });

            const taskIds = data.tasks.map(task => task.taskId);
            return { taskIds, summaries: data.tasks };

        } catch (e: any) {
            this.logger?.error('parser', 'Failed to parse solo.tasks', {
                error: e.message,
            });
            return { taskIds: [], summaries: [] };
        }
    }

    parseIcubeAgentStorage(
        value: string,
        workspaceInfo: WorkspaceInfo,
        sessionAgentMap?: Record<string, string>,
        inputHistory?: InputHistoryItem[]
    ): ParsedConversation[] {
        try {
            const data = JSON.parse(value) as IcubeAgentStorage;

            if (!data || !data.list || !Array.isArray(data.list)) {
                this.logger?.warn('parser', 'Invalid icube-agent-storage format', {
                    hasList: !!data?.list,
                    isArray: Array.isArray(data?.list)
                });
                return [];
            }

            this.logger?.info('parser', 'Parsing icube-agent-storage', {
                sessionCount: data.list.length,
                hasAgentMap: !!sessionAgentMap,
                hasInputHistory: !!inputHistory
            });

            const conversations: ParsedConversation[] = [];

            for (const session of data.list) {
                const conversationId = session.sessionId;

                let messages: Message[] = [];

                if (session.messages && session.messages.length > 0) {
                    messages = this.extractMessagesFromArray(session.messages);
                }

                if (messages.length === 0 && inputHistory && inputHistory.length > 0) {
                    const inputHistoryMessages = this.createMessagesFromInputHistory(inputHistory);
                    messages = inputHistoryMessages;
                }

                const messageCount = messages.length;

                let createdAt: number;
                let updatedAt: number;

                if (messages.length > 0) {
                    createdAt = messages[0].timestamp;
                    updatedAt = messages[messages.length - 1].timestamp;
                } else {
                    const now = Date.now();
                    createdAt = now;
                    updatedAt = now;
                }

                const agentType = sessionAgentMap?.[conversationId] || 'unknown';
                const title = this.generateTitleFromSession(session, messages, agentType);

                const contentHash = this.generateContentHash({
                    key: conversationId,
                    title,
                    messages: messages.map(m => m.content).join('|'),
                });

                const conversation: ParsedConversation = {
                    conversationId,
                    workspaceId: workspaceInfo.workspaceId,
                    projectName: workspaceInfo.projectName,
                    workspacePath: workspaceInfo.path,
                    title,
                    createdAt,
                    updatedAt,
                    messageCount,
                    messages,
                    rawKey: 'memento/icube-ai-agent-storage',
                    rawData: JSON.stringify(session),
                    contentHash,
                };

                conversations.push(conversation);
            }

            this.logger?.info('parser', 'Parsed icube-agent-storage sessions', {
                count: conversations.length
            });

            return conversations;
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to parse icube-agent-storage', {
                error: e.message,
            });
            return [];
        }
    }

    private extractMessagesFromArray(messagesData: any[]): Message[] {
        const messages: Message[] = [];

        for (let i = 0; i < messagesData.length; i++) {
            const msgData = messagesData[i];

            if (!msgData || typeof msgData !== 'object') {
                continue;
            }

            const role = this.parseRole(
                this.extractField<string>(msgData, this.messageMapping.role)
            );

            const content = this.extractField<string>(msgData, this.messageMapping.content) || '';
            const timestamp = this.extractTimestamp(msgData, this.messageMapping.timestamp) || Date.now();

            const message: Message = {
                id: uuidv4(),
                role,
                content,
                timestamp,
                idx: i,
                metadata: this.extractMetadata(msgData),
            };

            messages.push(message);
        }

        return messages;
    }

    private createMessagesFromInputHistory(inputHistory: InputHistoryItem[]): Message[] {
        const messages: Message[] = [];

        for (let i = 0; i < inputHistory.length; i++) {
            const item = inputHistory[i];

            if (!item || !item.inputText) {
                continue;
            }

            const message: Message = {
                id: uuidv4(),
                role: 'user',
                content: item.inputText,
                timestamp: Date.now(),
                idx: i,
                metadata: {
                    parsedQuery: item.parsedQuery,
                    multiMedia: item.multiMedia,
                    source: 'input_history'
                },
            };

            messages.push(message);
        }

        return messages;
    }

    private generateTitleFromSession(
        session: IcubeSession,
        messages: Message[],
        agentType: string
    ): string {
        if (messages.length > 0) {
            const firstUserMessage = messages.find(m => m.role === 'user');
            if (firstUserMessage && firstUserMessage.content) {
                const maxLength = 100;
                const content = firstUserMessage.content.trim();
                if (content.length <= maxLength) {
                    return content;
                }
                return content.substring(0, maxLength) + '...';
            }
        }

        return `Session (${agentType}) - ${session.sessionId.substring(0, 8)}`;
    }

    parseKeyValue(
        key: string,
        value: string,
        workspaceInfo: WorkspaceInfo
    ): ParsedConversation | null {
        try {
            const data = JSON.parse(value);

            if (!data || typeof data !== 'object') {
                this.logger?.warn('parser', 'Invalid JSON data type', { key });
                return null;
            }

            const conversationId = this.extractField<string>(data, this.fieldMapping.conversationId) ||
                this.extractIdFromKey(key) ||
                uuidv4();

            const messages = this.extractMessages(data);
            const messageCount = messages.length;

            let createdAt = this.extractTimestamp(data, this.fieldMapping.createdAt);
            let updatedAt = this.extractTimestamp(data, this.fieldMapping.updatedAt);

            if (!createdAt && messages.length > 0) {
                createdAt = messages[0].timestamp;
            }
            if (!updatedAt && messages.length > 0) {
                updatedAt = messages[messages.length - 1].timestamp;
            }

            const now = Date.now();
            createdAt = createdAt || now;
            updatedAt = updatedAt || now;

            const title = this.extractField<string>(data, this.fieldMapping.title) ||
                this.extractTitleFromMessages(messages);

            const contentHash = this.generateContentHash({
                key,
                title,
                messages: messages.map(m => m.content).join('|'),
            });

            return {
                conversationId,
                workspaceId: workspaceInfo.workspaceId,
                projectName: workspaceInfo.projectName,
                workspacePath: workspaceInfo.path,
                title,
                createdAt,
                updatedAt,
                messageCount,
                messages,
                rawKey: key,
                rawData: value,
                contentHash,
            };
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to parse key-value', {
                key,
                error: e.message,
            });
            return null;
        }
    }

    async parseAll(
        workspaceInfo: WorkspaceInfo,
        items: RawItemTableRow[],
        options?: {
            onProgress?: (current: number, total: number) => void;
        }
    ): Promise<{
        conversations: ParsedConversation[];
        errors: { key: string; error: string }[];
    }> {
        const conversations: ParsedConversation[] = [];
        const errors: { key: string; error: string }[] = [];
        const total = items.length;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            try {
                const conv = this.parseKeyValue(item.key, item.value, workspaceInfo);
                if (conv) {
                    conversations.push(conv);
                }
            } catch (e: any) {
                errors.push({ key: item.key, error: e.message });
                this.logger?.error('parser', 'Parse error for item', {
                    key: item.key,
                    error: e.message,
                });
            }

            if (options?.onProgress) {
                options.onProgress(i + 1, total);
            }
        }

        this.logger?.info('parser', 'Parsing complete', {
            workspaceId: workspaceInfo.workspaceId,
            conversationsFound: conversations.length,
            errors: errors.length,
        });

        return { conversations, errors };
    }

    private extractField<T>(data: Record<string, any>, fieldNames: string[]): T | undefined {
        for (const name of fieldNames) {
            const value = this.getNestedValue(data, name);
            if (value !== undefined && value !== null) {
                return value as T;
            }
        }
        return undefined;
    }

    private getNestedValue(obj: Record<string, any>, path: string): any {
        const parts = path.split('.');
        let current = obj;

        for (const part of parts) {
            if (current === null || current === undefined) {
                return undefined;
            }
            current = current[part];
        }

        return current;
    }

    private extractTimestamp(data: Record<string, any>, fieldNames: string[]): number | null {
        const value = this.extractField<number | string | Date>(data, fieldNames);

        if (value === undefined || value === null) {
            return null;
        }

        if (typeof value === 'number') {
            return value;
        }

        if (typeof value === 'string') {
            const parsed = Date.parse(value);
            if (!isNaN(parsed)) {
                return parsed;
            }
            const num = Number(value);
            if (!isNaN(num)) {
                return num;
            }
        }

        if (value instanceof Date) {
            return value.getTime();
        }

        return null;
    }

    private extractMessages(data: Record<string, any>): Message[] {
        const messagesField = this.extractField<any[]>(data, this.fieldMapping.messages);

        if (!messagesField || !Array.isArray(messagesField)) {
            return [];
        }

        const messages: Message[] = [];

        for (let i = 0; i < messagesField.length; i++) {
            const msgData = messagesField[i];

            if (!msgData || typeof msgData !== 'object') {
                continue;
            }

            const role = this.parseRole(
                this.extractField<string>(msgData, this.messageMapping.role)
            );

            const content = this.extractField<string>(msgData, this.messageMapping.content) || '';
            const timestamp = this.extractTimestamp(msgData, this.messageMapping.timestamp) || Date.now();

            const message: Message = {
                id: uuidv4(),
                role,
                content,
                timestamp,
                idx: i,
                metadata: this.extractMetadata(msgData),
            };

            messages.push(message);
        }

        return messages;
    }

    private parseRole(role?: string): 'user' | 'assistant' | 'system' {
        if (!role) {
            return 'user';
        }

        const lowerRole = role.toLowerCase();

        if (['user', 'human', 'me', '用户'].includes(lowerRole)) {
            return 'user';
        }

        if (['assistant', 'ai', 'bot', 'model', '助手', 'AI'].includes(lowerRole)) {
            return 'assistant';
        }

        if (['system', 'prompt', '指令', '系统'].includes(lowerRole)) {
            return 'system';
        }

        return 'user';
    }

    private extractMetadata(msgData: Record<string, any>): Record<string, any> {
        const metadata: Record<string, any> = {};
        const knownFields = [
            ...this.messageMapping.role,
            ...this.messageMapping.content,
            ...this.messageMapping.timestamp,
            'id',
            'idx',
            'index',
        ];

        for (const [key, value] of Object.entries(msgData)) {
            if (!knownFields.includes(key)) {
                metadata[key] = value;
            }
        }

        return Object.keys(metadata).length > 0 ? metadata : {};
    }

    private extractIdFromKey(key: string): string | null {
        const patterns = [
            /^chat:(.+)$/,
            /^ai\.conversation:(.+)$/,
            /^ai\.chat:(.+)$/,
            /^conversation:(.+)$/,
            /^trae\.chat:(.+)$/,
            /^trae\.conversation:(.+)$/,
            /^trae_cn\.chat:(.+)$/,
        ];

        for (const pattern of patterns) {
            const match = key.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }

        return null;
    }

    private extractTitleFromMessages(messages: Message[]): string | undefined {
        if (messages.length === 0) {
            return undefined;
        }

        const firstMessage = messages.find(m => m.role === 'user');
        if (firstMessage && firstMessage.content) {
            const maxLength = 100;
            const content = firstMessage.content.trim();
            if (content.length <= maxLength) {
                return content;
            }
            return content.substring(0, maxLength) + '...';
        }

        return undefined;
    }

    private generateContentHash(data: {
        key?: string;
        title?: string;
        messages: string;
    }): string {
        const hash = createHash('sha256');
        hash.update(data.key || '');
        hash.update(data.title || '');
        hash.update(data.messages);
        return hash.digest('hex');
    }
}
