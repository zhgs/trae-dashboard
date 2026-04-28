"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchStore = void 0;
class SearchStore {
    db;
    logger = null;
    constructor(db) {
        this.db = db;
    }
    setLogger(logger) {
        this.logger = logger;
    }
    async search(query, options = {}) {
        const startTime = Date.now();
        const { workspaceId, isFavorite, startDate, endDate, page = 1, pageSize = 20, highlight = true, snippetLength = 100, } = options;
        const conditions = [];
        const params = [];
        if (workspaceId) {
            conditions.push('c.workspace_id = ?');
            params.push(workspaceId);
        }
        if (isFavorite !== undefined) {
            conditions.push('c.is_favorite = ?');
            params.push(isFavorite ? 1 : 0);
        }
        if (startDate) {
            conditions.push('c.created_at >= ?');
            params.push(startDate);
        }
        if (endDate) {
            conditions.push('c.created_at <= ?');
            params.push(endDate);
        }
        const whereClause = conditions.length > 0
            ? 'AND ' + conditions.join(' AND ')
            : '';
        const countStmt = this.db.prepare(`
      SELECT COUNT(*) as total
      FROM conversations c
      JOIN conversations_fts fts ON c.id = fts.rowid
      WHERE conversations_fts MATCH ?
      ${whereClause}
    `);
        const countResult = countStmt.get(query, ...params);
        const total = countResult.total;
        const offset = (page - 1) * pageSize;
        const searchStmt = this.db.prepare(`
      SELECT 
        c.id,
        c.workspace_id,
        c.project_name,
        c.workspace_path,
        c.title,
        c.created_at,
        c.updated_at,
        c.message_count,
        c.is_favorite,
        c.tags,
        c.raw_key,
        c.content_hash,
        c.parsed_at,
        c.last_synced_at,
        snippet(conversations_fts, 2, '<mark>', '</mark>', '...', ?) as snippet,
        fts.rank
      FROM conversations c
      JOIN conversations_fts fts ON c.id = fts.rowid
      WHERE conversations_fts MATCH ?
      ${whereClause}
      ORDER BY fts.rank
      LIMIT ? OFFSET ?
    `);
        const results = searchStmt.all(snippetLength, query, ...params, pageSize, offset);
        const items = results.map(r => ({
            ...r,
            matchScore: r.rank,
        }));
        const searchTime = Date.now() - startTime;
        this.logger?.debug('search', 'Search completed', {
            query,
            total,
            searchTime,
        });
        return {
            items,
            total,
            searchTime,
        };
    }
    async searchWithMatches(query, options = {}) {
        const startTime = Date.now();
        const { items, total } = await this.search(query, options);
        const searchResults = [];
        for (const item of items) {
            const matchedMessages = await this.findMatchingMessages(item.id, query);
            searchResults.push({
                id: item.id,
                projectName: item.project_name,
                title: item.title,
                createdAt: item.created_at,
                updatedAt: item.updated_at,
                messageCount: item.message_count,
                isFavorite: item.is_favorite === 1,
                tags: JSON.parse(item.tags || '[]'),
                snippet: item.snippet,
                matchScore: item.matchScore,
                matchedMessages,
            });
        }
        return {
            items: searchResults,
            total,
            searchTime: Date.now() - startTime,
        };
    }
    async findMatchingMessages(conversationId, query) {
        const lowerQuery = query.toLowerCase();
        const stmt = this.db.prepare(`
      SELECT id, conversation_id, role, content, timestamp, idx, metadata
      FROM messages
      WHERE conversation_id = ?
      ORDER BY idx ASC
    `);
        const messages = stmt.all(conversationId);
        const matches = [];
        for (const msg of messages) {
            if (msg.content.toLowerCase().includes(lowerQuery)) {
                const snippet = this.extractSnippet(msg.content, query, 100);
                matches.push({
                    index: msg.idx,
                    role: msg.role,
                    content: msg.content,
                    snippet,
                });
            }
        }
        return matches.slice(0, 5);
    }
    extractSnippet(content, query, maxLength) {
        const lowerQuery = query.toLowerCase();
        const lowerContent = content.toLowerCase();
        const index = lowerContent.indexOf(lowerQuery);
        if (index === -1) {
            return content.length > maxLength
                ? content.substring(0, maxLength) + '...'
                : content;
        }
        const halfLength = Math.floor(maxLength / 2);
        const start = Math.max(0, index - halfLength);
        const end = Math.min(content.length, index + query.length + halfLength);
        let snippet = content.substring(start, end);
        if (start > 0) {
            snippet = '...' + snippet;
        }
        if (end < content.length) {
            snippet = snippet + '...';
        }
        return snippet;
    }
    async getTopProjects(limit = 10) {
        const stmt = this.db.prepare(`
      SELECT 
        project_name as name,
        COUNT(*) as count,
        MAX(workspace_id) as workspaceId
      FROM conversations
      WHERE project_name IS NOT NULL
      GROUP BY project_name
      ORDER BY count DESC
      LIMIT ?
    `);
        return stmt.all(limit);
    }
    async getTopTags(limit = 20) {
        const stmt = this.db.prepare(`
      SELECT 
        value as name,
        COUNT(*) as count
      FROM conversations, json_each(tags)
      GROUP BY value
      ORDER BY count DESC
      LIMIT ?
    `);
        return stmt.all(limit);
    }
    async getAllTags() {
        const stmt = this.db.prepare(`
      SELECT 
        value as name,
        COUNT(*) as count
      FROM conversations, json_each(tags)
      GROUP BY value
      ORDER BY name ASC
    `);
        return stmt.all();
    }
    async rebuildFTSIndex() {
        this.logger?.info('search', 'Rebuilding FTS index...');
        this.db.exec(`
      DELETE FROM conversations_fts;
      
      INSERT INTO conversations_fts(rowid, project_name, title, all_content)
      SELECT 
        c.id,
        c.project_name,
        c.title,
        COALESCE(
          (SELECT GROUP_CONCAT(m.content, ' ') 
           FROM messages m 
           WHERE m.conversation_id = c.id),
          ''
        )
      FROM conversations c;
    `);
        this.logger?.info('search', 'FTS index rebuilt successfully');
    }
}
exports.SearchStore = SearchStore;
//# sourceMappingURL=searchStore.js.map