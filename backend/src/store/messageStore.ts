import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { Message, MessageRecord } from '../types';
import { Logger } from '../logger';

export class MessageStore {
    private db: Database.Database;
    private logger: Logger | null = null;

    constructor(db: Database.Database) {
        this.db = db;
    }

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    async saveMessage(conversationId: string, message: Message): Promise<string> {
        const messageId = message.id || uuidv4();

        const existing = this.db.prepare(
            'SELECT id FROM messages WHERE id = ?'
        ).get(messageId);

        if (existing) {
            const updateStmt = this.db.prepare(`
        UPDATE messages SET
          role = ?,
          content = ?,
          timestamp = ?,
          idx = ?,
          metadata = ?
        WHERE id = ?
      `);
            updateStmt.run(
                message.role,
                message.content,
                message.timestamp,
                message.idx,
                JSON.stringify(message.metadata || {}),
                messageId
            );
        } else {
            const insertStmt = this.db.prepare(`
        INSERT INTO messages (
          id, conversation_id, role, content, timestamp, idx, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
            insertStmt.run(
                messageId,
                conversationId,
                message.role,
                message.content,
                message.timestamp,
                message.idx,
                JSON.stringify(message.metadata || {})
            );
        }

        return messageId;
    }

    async saveMessages(conversationId: string, messages: Message[]): Promise<{
        success: number;
        errors: string[];
    }> {
        const success = 0;
        const errors: string[] = [];

        const transaction = this.db.transaction((msgs: Message[]) => {
            for (const msg of msgs) {
                try {
                    this.saveMessage(conversationId, msg);
                } catch (e: any) {
                    errors.push(`${msg.idx}: ${e.message}`);
                }
            }
        });

        try {
            transaction(messages);
        } catch (e: any) {
            this.logger?.error('store', 'Message save transaction failed', {
                conversationId,
                error: e.message
            });
            throw e;
        }

        return {
            success: messages.length - errors.length,
            errors,
        };
    }

    async deleteMessages(conversationId: string): Promise<number> {
        const stmt = this.db.prepare(`
      DELETE FROM messages WHERE conversation_id = ?
    `);
        const result = stmt.run(conversationId);
        return result.changes;
    }

    async getMessages(conversationId: string): Promise<Message[]> {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ?
      ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId) as MessageRecord[];

        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }

    async getMessageCount(conversationId: string): Promise<number> {
        const stmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM messages WHERE conversation_id = ?
    `);
        const result = stmt.get(conversationId) as { count: number };
        return result.count;
    }

    async getMessagesByRole(conversationId: string, role: 'user' | 'assistant' | 'system'): Promise<Message[]> {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ? AND role = ?
      ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId, role) as MessageRecord[];

        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }

    async getRecentMessages(limit: number = 100): Promise<Message[]> {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      ORDER BY timestamp DESC
      LIMIT ?
    `);
        const records = stmt.all(limit) as MessageRecord[];

        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }

    async getAllContent(conversationId: string): Promise<string> {
        const stmt = this.db.prepare(`
      SELECT content FROM messages WHERE conversation_id = ? ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId) as { content: string }[];
        return records.map(r => r.content).join(' ');
    }
}
