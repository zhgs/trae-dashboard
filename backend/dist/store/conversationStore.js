"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversationStore = void 0;
class ConversationStore {
    db;
    logger = null;
    constructor(db) {
        this.db = db;
    }
    setLogger(logger) {
        this.logger = logger;
    }
    async saveConversation(conv) {
        const now = Date.now();
        const existing = this.db.prepare('SELECT id FROM conversations WHERE id = ?').get(conv.conversationId);
        if (existing) {
            const updateStmt = this.db.prepare(`
        UPDATE conversations SET
          project_name = ?,
          workspace_path = ?,
          title = ?,
          updated_at = ?,
          message_count = ?,
          raw_key = ?,
          content_hash = ?,
          last_synced_at = ?
        WHERE id = ?
      `);
            updateStmt.run(conv.projectName, conv.workspacePath, conv.title, conv.updatedAt, conv.messageCount, conv.rawKey, conv.contentHash, now, conv.conversationId);
            this.logger?.debug('store', 'Conversation updated', { id: conv.conversationId });
        }
        else {
            const insertStmt = this.db.prepare(`
        INSERT INTO conversations (
          id, workspace_id, project_name, workspace_path, title,
          created_at, updated_at, message_count, is_favorite, tags,
          raw_key, raw_data, content_hash, parsed_at, last_synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)
      `);
            insertStmt.run(conv.conversationId, conv.workspaceId, conv.projectName, conv.workspacePath, conv.title, conv.createdAt, conv.updatedAt, conv.messageCount, conv.rawKey, conv.rawData, conv.contentHash, now, now);
            this.logger?.debug('store', 'Conversation inserted', { id: conv.conversationId });
        }
        return conv.conversationId;
    }
    async saveConversations(conversations) {
        const success = 0;
        const skipped = 0;
        const errors = [];
        const transaction = this.db.transaction((convs) => {
            for (const conv of convs) {
                try {
                    this.saveConversation(conv);
                }
                catch (e) {
                    errors.push(`${conv.conversationId}: ${e.message}`);
                }
            }
        });
        try {
            transaction(conversations);
        }
        catch (e) {
            this.logger?.error('store', 'Transaction failed', { error: e.message });
            throw e;
        }
        return {
            success: conversations.length - errors.length,
            skipped: 0,
            errors,
        };
    }
    async getConversations(options) {
        const { page = 1, pageSize = 20, workspaceId, projectName, isFavorite, tags, startDate, endDate, sortBy = 'created_at', sortOrder = 'desc', searchKeyword, } = options;
        const conditions = ['1=1'];
        const params = [];
        if (workspaceId) {
            conditions.push('workspace_id = ?');
            params.push(workspaceId);
        }
        if (projectName) {
            conditions.push('project_name LIKE ?');
            params.push(`%${projectName}%`);
        }
        if (isFavorite !== undefined) {
            conditions.push('is_favorite = ?');
            params.push(isFavorite ? 1 : 0);
        }
        if (tags && tags.length > 0) {
            const tagConditions = tags.map(tag => {
                params.push(tag);
                return `json_extract(tags, '$') LIKE ?`;
            });
            conditions.push(`(${tagConditions.join(' OR ')})`);
        }
        if (startDate) {
            conditions.push('created_at >= ?');
            params.push(startDate);
        }
        if (endDate) {
            conditions.push('created_at <= ?');
            params.push(endDate);
        }
        if (searchKeyword) {
            conditions.push('(title LIKE ? OR project_name LIKE ?)');
            const keywordPattern = `%${searchKeyword}%`;
            params.push(keywordPattern);
            params.push(keywordPattern);
        }
        const whereClause = conditions.join(' AND ');
        const orderClause = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;
        const countStmt = this.db.prepare(`
      SELECT COUNT(*) as total FROM conversations WHERE ${whereClause}
    `);
        const countResult = countStmt.get(...params);
        const total = countResult.total;
        const offset = (page - 1) * pageSize;
        const queryStmt = this.db.prepare(`
      SELECT 
        id, workspace_id, project_name, workspace_path, title,
        created_at, updated_at, message_count, is_favorite, tags,
        raw_key, content_hash, parsed_at, last_synced_at
      FROM conversations
      WHERE ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `);
        const conversations = queryStmt.all(...params, pageSize, offset);
        for (const conv of conversations) {
            const previewStmt = this.db.prepare(`
        SELECT content FROM messages 
        WHERE conversation_id = ? 
        ORDER BY idx ASC 
        LIMIT 1
      `);
            const previewResult = previewStmt.get(conv.id);
            if (previewResult) {
                conv.preview = previewResult.content.substring(0, 200);
            }
        }
        return {
            data: conversations,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        };
    }
    async getConversation(id) {
        const convStmt = this.db.prepare(`
      SELECT * FROM conversations WHERE id = ?
    `);
        const conversation = convStmt.get(id);
        if (!conversation) {
            return null;
        }
        const msgStmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ?
      ORDER BY idx ASC
    `);
        const messages = msgStmt.all(id).map((msg) => ({
            ...msg,
            metadata: msg.metadata ? JSON.parse(msg.metadata) : {},
        }));
        return { conversation, messages };
    }
    async setFavorite(id, isFavorite) {
        const stmt = this.db.prepare(`
      UPDATE conversations SET is_favorite = ? WHERE id = ?
    `);
        const result = stmt.run(isFavorite ? 1 : 0, id);
        return result.changes > 0;
    }
    async setTags(id, tags) {
        const stmt = this.db.prepare(`
      UPDATE conversations SET tags = ? WHERE id = ?
    `);
        const result = stmt.run(JSON.stringify(tags), id);
        return result.changes > 0;
    }
    async isDuplicate(contentHash) {
        const stmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM conversations WHERE content_hash = ?
    `);
        const result = stmt.get(contentHash);
        return result.count > 0;
    }
    async getStats() {
        const convCountStmt = this.db.prepare('SELECT COUNT(*) as count FROM conversations');
        const convCount = convCountStmt.get();
        const msgCountStmt = this.db.prepare('SELECT COUNT(*) as count FROM messages');
        const msgCount = msgCountStmt.get();
        const wsCountStmt = this.db.prepare('SELECT COUNT(*) as count FROM workspaces');
        const wsCount = wsCountStmt.get();
        const favCountStmt = this.db.prepare('SELECT COUNT(*) as count FROM conversations WHERE is_favorite = 1');
        const favCount = favCountStmt.get();
        const lastParsedStmt = this.db.prepare('SELECT MAX(parsed_at) as last_parsed FROM conversations');
        const lastParsed = lastParsedStmt.get();
        const tagsStmt = this.db.prepare(`
      SELECT DISTINCT value as tag
      FROM conversations, json_each(tags)
    `);
        const tags = tagsStmt.all();
        return {
            totalConversations: convCount.count,
            totalMessages: msgCount.count,
            totalWorkspaces: wsCount.count,
            favoriteCount: favCount.count,
            tagCount: tags.length,
            lastParsedAt: lastParsed.last_parsed,
        };
    }
    async saveWorkspace(workspace) {
        const now = Date.now();
        const existing = this.db.prepare('SELECT id FROM workspaces WHERE id = ?').get(workspace.id);
        if (existing) {
            const updateStmt = this.db.prepare(`
        UPDATE workspaces SET
          path = ?,
          project_name = ?,
          db_path = ?,
          last_modified_at = ?,
          updated_at = ?
        WHERE id = ?
      `);
            updateStmt.run(workspace.path, workspace.projectName, workspace.dbPath, workspace.lastModified, now, workspace.id);
        }
        else {
            const insertStmt = this.db.prepare(`
        INSERT INTO workspaces (
          id, path, project_name, db_path, last_modified_at,
          is_enabled, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `);
            insertStmt.run(workspace.id, workspace.path, workspace.projectName, workspace.dbPath, workspace.lastModified, now, now);
        }
    }
    async getWorkspaces() {
        const stmt = this.db.prepare('SELECT * FROM workspaces ORDER BY created_at DESC');
        return stmt.all();
    }
    async updateWorkspaceScanTime(workspaceId) {
        const now = Date.now();
        const stmt = this.db.prepare(`
      UPDATE workspaces SET last_scanned_at = ?, updated_at = ? WHERE id = ?
    `);
        stmt.run(now, now, workspaceId);
    }
}
exports.ConversationStore = ConversationStore;
//# sourceMappingURL=conversationStore.js.map