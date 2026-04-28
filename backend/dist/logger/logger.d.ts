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
export declare class Logger {
    private db;
    private level;
    private levelPriority;
    constructor(db: Database.Database);
    private initTable;
    private shouldLog;
    debug(module: string, message: string, details?: Record<string, any>): void;
    info(module: string, message: string, details?: Record<string, any>): void;
    warn(module: string, message: string, details?: Record<string, any>): void;
    error(module: string, message: string, details?: Record<string, any>): void;
    private log;
    query(options: LogQueryOptions): Promise<{
        logs: LogEntry[];
        total: number;
    }>;
    clear(olderThan?: number): Promise<number>;
    export(format: 'json' | 'txt'): Promise<string>;
    setLevel(level: LogLevel): void;
    getLevel(): LogLevel;
    getStats(): Promise<{
        total: number;
        byLevel: Record<LogLevel, number>;
        byModule: Record<string, number>;
        today: number;
        thisWeek: number;
    }>;
}
//# sourceMappingURL=logger.d.ts.map