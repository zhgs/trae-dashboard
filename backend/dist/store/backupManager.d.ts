import Database from 'better-sqlite3';
import { BackupInfo } from '../types';
import { Logger } from '../logger';
export declare class BackupManager {
    private db;
    private dbPath;
    private backupDir;
    private logger;
    constructor(db: Database.Database, dbPath: string, dataDir: string);
    setLogger(logger: Logger): void;
    private ensureBackupDir;
    createBackup(name?: string, description?: string): Promise<BackupInfo>;
    restoreBackup(backupId: string): Promise<boolean>;
    deleteBackup(backupId: string): Promise<boolean>;
    listBackups(): Promise<BackupInfo[]>;
    getBackup(backupId: string): Promise<BackupInfo | null>;
    cleanOldBackups(maxAgeDays?: number, keepLatest?: number): Promise<number>;
}
//# sourceMappingURL=backupManager.d.ts.map