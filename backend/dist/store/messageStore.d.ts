import Database from 'better-sqlite3';
import { Message } from '../types';
import { Logger } from '../logger';
export declare class MessageStore {
    private db;
    private logger;
    constructor(db: Database.Database);
    setLogger(logger: Logger): void;
    saveMessage(conversationId: string, message: Message): Promise<string>;
    saveMessages(conversationId: string, messages: Message[]): Promise<{
        success: number;
        errors: string[];
    }>;
    deleteMessages(conversationId: string): Promise<number>;
    getMessages(conversationId: string): Promise<Message[]>;
    getMessageCount(conversationId: string): Promise<number>;
    getMessagesByRole(conversationId: string, role: 'user' | 'assistant' | 'system'): Promise<Message[]>;
    getRecentMessages(limit?: number): Promise<Message[]>;
    getAllContent(conversationId: string): Promise<string>;
}
//# sourceMappingURL=messageStore.d.ts.map