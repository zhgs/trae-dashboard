import Database from 'better-sqlite3';
import { LogEntry } from '../types';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogQueryOptions {
    level?: LogLevel;
    module?: string;
    startDate?: number;
    endDate?: number;
    page?: number;
    pageSize?: number;
}

export class Logger {
    private db: Database.Database;
    private level: LogLevel = 'info';
    private levelPriority: Record<LogLevel, number> = {
        debug: 0,
        info: 1,
        warn: 2,
        error: 3,
    };

    constructor(db: Database.Database) {
        this.db = db;
        this.initTable();
    }

    private initTable(): void {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp INTEGER NOT NULL,
        level TEXT NOT NULL,
        module TEXT NOT NULL,
        message TEXT NOT NULL,
        details TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level);
      CREATE INDEX IF NOT EXISTS idx_logs_module ON logs(module);
      CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(created_at DESC);
    `);
    }

    private shouldLog(level: LogLevel): boolean {
        return this.levelPriority[level] >= this.levelPriority[this.level];
    }

    debug(module: string, message: string, details?: Record<string, any>): void {
        if (!this.shouldLog('debug')) return;
        this.log('debug', module, message, details);
    }

    info(module: string, message: string, details?: Record<string, any>): void {
        if (!this.shouldLog('info')) return;
        this.log('info', module, message, details);
    }

    warn(module: string, message: string, details?: Record<string, any>): void {
        if (!this.shouldLog('warn')) return;
        this.log('warn', module, message, details);
    }

    error(module: string, message: string, details?: Record<string, any>): void {
        if (!this.shouldLog('error')) return;
        this.log('error', module, message, details);
    }

    private log(level: LogLevel, module: string, message: string, details?: Record<string, any>): void {
        const now = Date.now();
        const detailsStr = details ? JSON.stringify(details) : null;

        try {
            const stmt = this.db.prepare(`
        INSERT INTO logs (timestamp, level, module, message, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
            stmt.run(now, level, module, message, detailsStr, now);
        } catch (e) {
            console.error('Failed to write log:', e);
        }
    }

    async query(options: LogQueryOptions): Promise<{
        logs: LogEntry[];
        total: number;
    }> {
        const {
            level,
            module,
            startDate,
            endDate,
            page = 1,
            pageSize = 50,
        } = options;

        const conditions: string[] = [];
        const params: any[] = [];

        if (level) {
            conditions.push('level = ?');
            params.push(level);
        }

        if (module) {
            conditions.push('module = ?');
            params.push(module);
        }

        if (startDate) {
            conditions.push('timestamp >= ?');
            params.push(startDate);
        }

        if (endDate) {
            conditions.push('timestamp <= ?');
            params.push(endDate);
        }

        const whereClause = conditions.length > 0
            ? 'WHERE ' + conditions.join(' AND ')
            : '';

        const countStmt = this.db.prepare(`
      SELECT COUNT(*) as total FROM logs ${whereClause}
    `);
        const countResult = countStmt.get(...params) as { total: number };
        const total = countResult.total;

        const offset = (page - 1) * pageSize;
        const queryStmt = this.db.prepare(`
      SELECT id, timestamp, level, module, message, details, created_at
      FROM logs ${whereClause}
      ORDER BY timestamp DESC
      LIMIT ? OFFSET ?
    `);
        const logs = queryStmt.all(...params, pageSize, offset) as LogEntry[];

        return { logs, total };
    }

    async clear(olderThan?: number): Promise<number> {
        let deletedCount = 0;

        if (olderThan) {
            const stmt = this.db.prepare(`
        DELETE FROM logs WHERE timestamp < ?
      `);
            const result = stmt.run(olderThan);
            deletedCount = result.changes;
        } else {
            const stmt = this.db.prepare(`DELETE FROM logs`);
            const result = stmt.run();
            deletedCount = result.changes;
        }

        return deletedCount;
    }

    async export(format: 'json' | 'txt'): Promise<string> {
        const { logs } = await this.query({ pageSize: 10000 });

        if (format === 'json') {
            return JSON.stringify(logs, null, 2);
        } else {
            return logs.map(log => {
                const date = new Date(log.timestamp);
                const detailsStr = log.details ? `\n  Details: ${log.details}` : '';
                return `[${date.toISOString()}] [${log.level.toUpperCase()}] [${log.module}] ${log.message}${detailsStr}`;
            }).join('\n');
        }
    }

    setLevel(level: LogLevel): void {
        this.level = level;
    }

    getLevel(): LogLevel {
        return this.level;
    }

    getStats(): Promise<{
        total: number;
        byLevel: Record<LogLevel, number>;
        byModule: Record<string, number>;
        today: number;
        thisWeek: number;
    }> {
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;
        const weekMs = 7 * dayMs;
        const todayStart = now - (now % dayMs);
        const weekStart = now - weekMs;

        const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM logs');
        const totalResult = totalStmt.get() as { count: number };

        const levelStmt = this.db.prepare(`
      SELECT level, COUNT(*) as count FROM logs GROUP BY level
    `);
        const levelResults = levelStmt.all() as { level: LogLevel; count: number }[];

        const moduleStmt = this.db.prepare(`
      SELECT module, COUNT(*) as count FROM logs GROUP BY module
    `);
        const moduleResults = moduleStmt.all() as { module: string; count: number }[];

        const todayStmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM logs WHERE timestamp >= ?
    `);
        const todayResult = todayStmt.get(todayStart) as { count: number };

        const weekStmt = this.db.prepare(`
      SELECT COUNT(*) as count FROM logs WHERE timestamp >= ?
    `);
        const weekResult = weekStmt.get(weekStart) as { count: number };

        const byLevel: Record<LogLevel, number> = {
            debug: 0,
            info: 0,
            warn: 0,
            error: 0,
        };
        levelResults.forEach(r => {
            byLevel[r.level] = r.count;
        });

        const byModule: Record<string, number> = {};
        moduleResults.forEach(r => {
            byModule[r.module] = r.count;
        });

        return Promise.resolve({
            total: totalResult.count,
            byLevel,
            byModule,
            today: todayResult.count,
            thisWeek: weekResult.count,
        });
    }
}
