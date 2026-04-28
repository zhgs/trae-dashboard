import Database from 'better-sqlite3';
import { RawItemTableRow } from './types';
import { Logger } from '../logger';

export class DbReader {
    private db: Database.Database | null = null;
    private dbPath: string;
    private logger: Logger | null = null;

    constructor(dbPath: string) {
        this.dbPath = dbPath;
    }

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    async openReadonly(): Promise<void> {
        if (this.db) {
            return;
        }

        this.logger?.info('parser', 'Opening database in readonly mode', {
            path: this.dbPath,
        });

        try {
            this.db = new Database(this.dbPath, {
                readonly: true,
                fileMustExist: true
            });
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to open database', {
                path: this.dbPath,
                error: e.message,
            });
            throw new Error(`Failed to open database: ${e.message}`);
        }
    }

    close(): void {
        if (this.db) {
            this.db.close();
            this.db = null;
            this.logger?.debug('parser', 'Database closed', { path: this.dbPath });
        }
    }

    async getAllKeys(): Promise<string[]> {
        if (!this.db) {
            throw new Error('Database not opened');
        }

        try {
            const stmt = this.db.prepare(
                "SELECT name FROM sqlite_master WHERE type='table' AND name='ItemTable'"
            );
            const tableExists = stmt.get();

            if (!tableExists) {
                this.logger?.warn('parser', 'ItemTable not found in database', {
                    path: this.dbPath,
                });
                return [];
            }

            const keysStmt = this.db.prepare('SELECT key FROM ItemTable');
            const rows = keysStmt.all() as { key: string }[];
            return rows.map(r => r.key);
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to get all keys', { error: e.message });
            return [];
        }
    }

    async getChatKeys(): Promise<string[]> {
        const allKeys = await this.getAllKeys();

        return allKeys.filter(key => this.isValidChatKey(key));
    }

    isValidChatKey(key: string): boolean {
        const CHAT_KEY_PATTERNS = [
            /^chat:/,
            /^ai\.conversation:/,
            /^ai\.chat:/,
            /^conversation:/,
            /^trae\.chat:/,
            /^trae\.conversation:/,
            /^trae_cn\.chat:/,
            /^memento\/icube-ai-agent-storage$/,
            /^icube_session_agent_map$/,
            /^.*_ai-chat:sessionRelation:.*$/,
            /^chat\.ChatSessionStore\.index$/,
            /^icube-ai-agent-storage-input-history$/,
            /^solo\.tasks$/,
            /^ai\.solo\.task:/,
        ];

        return CHAT_KEY_PATTERNS.some(pattern => pattern.test(key));
    }

    isSessionStorageKey(key: string): boolean {
        return key === 'memento/icube-ai-agent-storage';
    }

    isSessionAgentMapKey(key: string): boolean {
        return key === 'icube_session_agent_map';
    }

    isSessionRelationKey(key: string): boolean {
        return /^.*_ai-chat:sessionRelation:.*$/.test(key);
    }

    isInputHistoryKey(key: string): boolean {
        return key === 'icube-ai-agent-storage-input-history';
    }

    async getItem(key: string): Promise<RawItemTableRow | null> {
        if (!this.db) {
            throw new Error('Database not opened');
        }

        try {
            const stmt = this.db.prepare('SELECT key, value FROM ItemTable WHERE key = ?');
            const row = stmt.get(key) as RawItemTableRow | undefined;
            return row || null;
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to get item', {
                key,
                error: e.message
            });
            return null;
        }
    }

    async getAllItems(): Promise<RawItemTableRow[]> {
        if (!this.db) {
            throw new Error('Database not opened');
        }

        try {
            const stmt = this.db.prepare('SELECT key, value FROM ItemTable');
            return stmt.all() as RawItemTableRow[];
        } catch (e: any) {
            this.logger?.error('parser', 'Failed to get all items', {
                error: e.message
            });
            return [];
        }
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
