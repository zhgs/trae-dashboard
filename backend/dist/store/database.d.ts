import Database from 'better-sqlite3';
import { Logger } from '../logger';
export declare class DatabaseManager {
    private db;
    private dbPath;
    private logger;
    constructor(dataDir: string);
    private ensureDataDir;
    setLogger(logger: Logger): void;
    init(): Promise<void>;
    private runMigrations;
    getDb(): Database.Database;
    close(): Promise<void>;
    backup(destPath?: string): Promise<{
        path: string;
        size: number;
    }>;
    restore(backupPath: string): Promise<void>;
    reset(): Promise<void>;
}
//# sourceMappingURL=database.d.ts.map