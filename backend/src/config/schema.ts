export function validateConfig(config: unknown): config is AppConfig {
    if (typeof config !== 'object' || config === null) return false;

    const c = config as Record<string, unknown>;

    if (!Array.isArray(c.paths)) return false;
    if (!c.watcher || typeof c.watcher !== 'object') return false;
    if (!c.database || typeof c.database !== 'object') return false;
    if (typeof c.version !== 'string') return false;
    if (typeof c.updatedAt !== 'number') return false;

    return true;
}

export function validatePathConfig(path: unknown): path is PathConfig {
    if (typeof path !== 'object' || path === null) return false;

    const p = path as Record<string, unknown>;

    if (typeof p.id !== 'string') return false;
    if (typeof p.path !== 'string') return false;
    if (p.type !== 'default' && p.type !== 'custom') return false;
    if (typeof p.enabled !== 'boolean') return false;
    if (typeof p.createdAt !== 'number') return false;

    return true;
}

import { AppConfig, PathConfig } from '../types';
