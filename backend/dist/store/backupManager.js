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
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackupManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const uuid_1 = require("uuid");
class BackupManager {
    db;
    dbPath;
    backupDir;
    logger = null;
    constructor(db, dbPath, dataDir) {
        this.db = db;
        this.dbPath = dbPath;
        this.backupDir = path.join(dataDir, 'backups');
        this.ensureBackupDir();
    }
    setLogger(logger) {
        this.logger = logger;
    }
    ensureBackupDir() {
        if (!fs.existsSync(this.backupDir)) {
            fs.mkdirSync(this.backupDir, { recursive: true });
        }
    }
    async createBackup(name, description) {
        const timestamp = Date.now();
        const backupName = name || `backup-${new Date(timestamp).toISOString().replace(/[:.]/g, '-')}`;
        const backupFilename = `${backupName}.db`;
        const backupPath = path.join(this.backupDir, backupFilename);
        this.db.backup(backupPath);
        const stats = fs.statSync(backupPath);
        const backupId = (0, uuid_1.v4)();
        const insertStmt = this.db.prepare(`
      INSERT INTO backups (id, name, file_path, size, description, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
        insertStmt.run(backupId, backupName, backupPath, stats.size, description || null, timestamp);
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
    async restoreBackup(backupId) {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        const backup = stmt.get(backupId);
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
    async deleteBackup(backupId) {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        const backup = stmt.get(backupId);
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
    async listBackups() {
        const stmt = this.db.prepare(`
      SELECT * FROM backups ORDER BY created_at DESC
    `);
        return stmt.all();
    }
    async getBackup(backupId) {
        const stmt = this.db.prepare(`
      SELECT * FROM backups WHERE id = ?
    `);
        return stmt.get(backupId) || null;
    }
    async cleanOldBackups(maxAgeDays = 30, keepLatest = 5) {
        const backups = await this.listBackups();
        const now = Date.now();
        const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
        const toDelete = [];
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
            }
            catch (e) {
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
exports.BackupManager = BackupManager;
//# sourceMappingURL=backupManager.js.map