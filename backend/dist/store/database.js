"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
class DatabaseManager {
    db = null;
    dbPath;
    logger = null;
    constructor(dataDir) {
        this.dbPath = path.join(dataDir, 'app.db');
        this.ensureDataDir(dataDir);
    }
    ensureDataDir(dir) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
    setLogger(logger) {
        this.logger = logger;
    }
    async init() {
        if (this.db) {
            return;
        }
        this.db = new better_sqlite3_1.default(this.dbPath);
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('synchronous = NORMAL');
        this.db.pragma('foreign_keys = ON');
        await this.runMigrations();
        this.logger?.info('database', 'Database initialized successfully', {
            path: this.dbPath,
        });
    }
    async runMigrations() {
        if (!this.db)
            return;
        const versionRow = this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'").get();
        let currentVersion = 0;
        if (versionRow) {
            const versionResult = this.db.prepare('SELECT MAX(version) as max_version FROM schema_version').get();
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
                this.db.prepare('INSERT INTO schema_version (version, applied_at) VALUES (?, ?)').run(migration.version, Date.now());
                this.logger?.info('database', `Migration applied`, {
                    version: migration.version,
                    file: migration.file,
                });
            }
        }
    }
    getDb() {
        if (!this.db) {
            throw new Error('Database not initialized');
        }
        return this.db;
    }
    async close() {
        if (this.db) {
            this.db.close();
            this.db = null;
            this.logger?.info('database', 'Database connection closed');
        }
    }
    async backup(destPath) {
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
    async restore(backupPath) {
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
        }
        catch (e) {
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
    async reset() {
        await this.close();
        if (fs.existsSync(this.dbPath)) {
            fs.unlinkSync(this.dbPath);
        }
        const walPath = this.dbPath + '-wal';
        const shmPath = this.dbPath + '-shm';
        if (fs.existsSync(walPath))
            fs.unlinkSync(walPath);
        if (fs.existsSync(shmPath))
            fs.unlinkSync(shmPath);
        await this.init();
        this.logger?.info('database', 'Database reset successfully');
    }
}
exports.DatabaseManager = DatabaseManager;
//# sourceMappingURL=database.js.map