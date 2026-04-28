import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { BackupInfo } from '../types';
import { Logger } from '../logger';

export class BackupManager {
    private db: Database.Database;
    private dbPath: string;
    private backupDir: string;
    private logger: Logger | null = null;

    constructor(db: Database.Database, dbPath: string, dataDir: string) {
        this.db = db;
        this.dbPath = dbPath;
        this.backupDir = path.join(dataDir, 'backups');
        this.ensureBackupDir();
    }

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    private ensureBackupDir(): void {
        if (!fs.existsSync(this.backupDir)) {
            fs.mkdirSync(this.backupDir, { recursive: true });
        }
    }

    async createBackup(name?: string, description?: string): Promise<BackupInfo> {
        const timestamp = Date.now();
        const backupName = name || `backup-${new Date(timestamp).toISOString().replace(/[:.]/g, '-')}`;
        const backupFilename = `${backupName}.db`;
        const backupPath = path.join(this.backupDir, backupFilename);

        this.db.backup(backupPath);

        const stats = fs.statSync(backupPath);
        const backupId = uuidv4();

        const insertStmt = this.db.prepare(`
      INSERT INTO backups (id, name, file_path, size, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
        insertStmt.run(
            backupId,
            backupName,
            backupPath,
            stats.size,
            description || null,
            timestamp
        );

        this.logger?.info('backup', 'Backup created', {
            id: backupId,
            name: backupName,
            size: stats.size,
        });

        return {
            id: backupId,
            name: backupName,
            file_path: backupPath,
            size: stats.size,
            description,
            created_at: timestamp,
        };
    }

    async restoreBackup(backupId: string): Promise<boolean> {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        const backup = stmt.get(backupId) as BackupInfo | undefined;

        if (!backup) {
            throw new Error('Backup not found');
        }

        if (!fs.existsSync(backup.file_path)) {
            throw new Error('Backup file not found');
        }

        const tempPath = this.dbPath + '.tmp';
        const originalPath = this.dbPath + '.original';

        try {
            fs.copyFileSync(backup.file_path, tempPath);

            if (fs.existsSync(this.dbPath)) {
                fs.renameSync(this.dbPath, originalPath);
            }

            fs.renameSync(tempPath, this.dbPath);

            if (fs.existsSync(originalPath)) {
                fs.unlinkSync(originalPath);
            }

            this.logger?.info('backup', 'Database restored from backup', {
                backupId,
                name: backup.name,
            });

            return true;
        } catch (e) {
            if (fs.existsSync(tempPath)) {
                fs.unlinkSync(tempPath);
            }
            if (fs.existsSync(originalPath)) {
                if (fs.existsSync(this.dbPath)) {
                    fs.unlinkSync(this.dbPath);
                }
                fs.renameSync(originalPath, this.dbPath);
            }
            throw e;
        }
    }

    async deleteBackup(backupId: string): Promise<boolean> {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        const backup = stmt.get(backupId) as BackupInfo | undefined;

        if (!backup) {
            return false;
        }

        if (fs.existsSync(backup.file_path)) {
            fs.unlinkSync(backup.file_path);
        }

        const deleteStmt = this.db.prepare(`
      DELETE FROM backups WHERE id = ?
    `);
        const result = deleteStmt.run(backupId);

        this.logger?.info('backup', 'Backup deleted', {
            backupId,
            name: backup.name,
        });

        return result.changes > 0;
    }

    async listBackups(): Promise<BackupInfo[]> {
        const stmt = this.db.prepare(`
      SELECT * FROM backups ORDER BY created_at DESC
    `);
        return stmt.all() as BackupInfo[];
    }

    async getBackup(backupId: string): Promise<BackupInfo | null> {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        return (stmt.get(backupId) as BackupInfo) || null;
    }

    async cleanOldBackups(maxAgeDays: number = 30, keepLatest: number = 5): Promise<number> {
        const backups = await this.listBackups();
        const now = Date.now();
        const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;

        const toDelete: BackupInfo[] = [];
        const keepCount = Math.min(keepLatest, backups.length);

        for (let i = keepCount; i < backups.length; i++) {
            const backup = backups[i];
            const age = now - backup.created_at;

            if (age > maxAgeMs) {
                toDelete.push(backup);
            }
        }

        let deletedCount = 0;
        for (const backup of toDelete) {
            try {
                await this.deleteBackup(backup.id);
                deletedCount++;
            } catch (e) {
                this.logger?.warn('backup', 'Failed to delete old backup', {
                    backupId: backup.id,
                    error: e,
                });
            }
        }

        if (deletedCount > 0) {
            this.logger?.info('backup', 'Cleaned old backups', {
                deletedCount,
                maxAgeDays,
                keepLatest,
            });
        }

        return deletedCount;
    }
}
