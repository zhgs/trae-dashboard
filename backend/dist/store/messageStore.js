"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageStore = void 0;
const uuid_1 = require("uuid");
class MessageStore {
    db;
    logger = null;
    constructor(db) {
        this.db = db;
    }
    setLogger(logger) {
        this.logger = logger;
    }
    async saveMessage(conversationId, message) {
        const messageId = message.id || (0, uuid_1.v4)();
        const existing = this.db.prepare('SELECT id FROM messages WHERE id = ?').get(messageId);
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
            updateStmt.run(message.role, message.content, message.timestamp, message.idx, JSON.stringify(message.metadata || {}), messageId);
        }
        else {
            const insertStmt = this.db.prepare(`
        INSERT INTO messages (
          id, conversation_id, role, content, timestamp, idx, metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
            insertStmt.run(messageId, conversationId, message.role, message.content, message.timestamp, message.idx, JSON.stringify(message.metadata || {}));
        }
        return messageId;
    }
    async saveMessages(conversationId, messages) {
        const success = 0;
        const errors = [];
        const transaction = this.db.transaction((msgs) => {
            for (const msg of msgs) {
                try {
                    this.saveMessage(conversationId, msg);
                }
                catch (e) {
                    errors.push(`${msg.idx}: ${e.message}`);
                }
            }
        });
        try {
            transaction(messages);
        }
        catch (e) {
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
    async deleteMessages(conversationId) {
        const stmt = this.db.prepare(`
      DELETE FROM messages WHERE conversation_id = ?
    `);
        const result = stmt.run(conversationId);
        return result.changes;
    }
    async getMessages(conversationId) {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ?
      ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId);
        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }
    async getMessageCount(conversationId) {
        const stmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM messages WHERE conversation_id = ?
    `);
        const result = stmt.get(conversationId);
        return result.count;
    }
    async getMessagesByRole(conversationId, role) {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ? AND role = ?
      ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId, role);
        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }
    async getRecentMessages(limit = 100) {
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      ORDER BY timestamp DESC
      LIMIT ?
    `);
        const records = stmt.all(limit);
        return records.map(record => ({
            id: record.id,
            role: record.role,
            content: record.content,
            timestamp: record.timestamp,
            idx: record.idx,
            metadata: record.metadata ? JSON.parse(record.metadata) : undefined,
        }));
    }
    async getAllContent(conversationId) {
        const stmt = this.db.prepare(`
      SELECT content FROM messages WHERE conversation_id = ? ORDER BY idx ASC
    `);
        const records = stmt.all(conversationId);
        return records.map(r => r.content).join(' ');
    }
}
exports.MessageStore = MessageStore;
//# sourceMappingURL=messageStore.js.map