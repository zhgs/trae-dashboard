import * as fs from 'fs';
import * as path from 'path';
import Database from 'better-sqlite3';
import { Logger } from '../logger';

export class DatabaseManager {
    private db: Database.Database | null = null;
    private dbPath: string;
    private logger: Logger | null = null;

    constructor(dataDir: string) {
        this.dbPath = path.join(dataDir, 'app.db');
        this.ensureDataDir(dataDir);
    }

    private ensureDataDir(dir: string): void {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    async init(): Promise<void> {
        if (this.db) {
            return;
        }

        this.db = new Database(this.dbPath);

        this.db.pragma('journal_mode = WAL');
        this.db.pragma('synchronous = NORMAL');
        this.db.pragma('foreign_keys = ON');

        await this.runMigrations();

        this.logger?.info('database', 'Database initialized successfully', {
            path: this.dbPath,
        });
    }

    private async runMigrations(): Promise<void> {
        if (!this.db) return;

        const versionRow = this.db.prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'"
        ).get();

        let currentVersion = 0;
        if (versionRow) {
            const versionResult = this.db.prepare(
                'SELECT MAX(version) as max_version FROM schema_version'
            ).get() as { max_version: number } | undefined;
            currentVersion = versionResult?.max_version || 0;
        }

        const migrations = [
            { version: 1, file: '001_init.sql' },
            { version: 2, file: '002_fts5.sql' },
        ];

        for (const migration of migrations) {
            if (migration.version > currentVersion) {
                const migrationPath = path.join(__dirname, 'migrations', migration.file);
                const sql = fs.readFileSync(migrationPath, 'utf-8');

                this.db.exec(sql);

                this.db.prepare(
                    'INSERT INTO schema_version (version, applied_at) VALUES (?, ?)'
                ).run(migration.version, Date.now());

                this.logger?.info('database', `Migration applied`, {
                    version: migration.version,
                    file: migration.file,
                });
            }
        }
    }

    getDb(): Database.Database {
        if (!this.db) {
            throw new Error('Database not initialized');
        }
        return this.db;
    }

    async close(): Promise<void> {
        if (this.db) {
            this.db.close();
            this.db = null;
            this.logger?.info('database', 'Database connection closed');
        }
    }

    async backup(destPath?: string): Promise<{
        path: string;
        size: number;
    }> {
        const backupDir = destPath || path.dirname(this.dbPath);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFilename = `backup-${timestamp}.db`;
        const backupPath = path.join(backupDir, 'backups', backupFilename);

        if (!fs.existsSync(path.dirname(backupPath))) {
            fs.mkdirSync(path.dirname(backupPath), { recursive: true });
        }

        if (!this.db) {
            throw new Error('Database not initialized');
        }

        this.db.backup(backupPath);

        const stats = fs.statSync(backupPath);

        this.logger?.info('database', 'Backup created successfully', {
            path: backupPath,
            size: stats.size,
        });

        return {
            path: backupPath,
            size: stats.size,
        };
    }

    async restore(backupPath: string): Promise<void> {
        if (!fs.existsSync(backupPath)) {
            throw new Error('Backup file not found');
        }

        await this.close();

        const tempPath = this.dbPath + '.tmp';
        const originalPath = this.dbPath + '.original';

        try {
            fs.copyFileSync(backupPath, tempPath);

            if (fs.existsSync(this.dbPath)) {
                fs.renameSync(this.dbPath, originalPath);
            }

            fs.renameSync(tempPath, this.dbPath);

            if (fs.existsSync(originalPath)) {
                fs.unlinkSync(originalPath);
            }

            await this.init();

            this.logger?.info('database', 'Database restored from backup', {
                backupPath,
            });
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

    async reset(): Promise<void> {
        await this.close();

        if (fs.existsSync(this.dbPath)) {
            fs.unlinkSync(this.dbPath);
        }

        const walPath = this.dbPath + '-wal';
        const shmPath = this.dbPath + '-shm';

        if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
        if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);

        await this.init();

        this.logger?.info('database', 'Database reset successfully');
    }
}
