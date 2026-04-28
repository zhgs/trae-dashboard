"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateConfig = validateConfig;
exports.validatePathConfig = validatePathConfig;
function validateConfig(config) {
    if (typeof config !== 'object' || config === null)
        return false;
    const c = config;
    if (!Array.isArray(c.paths))
        return false;
    if (!c.watcher || typeof c.watcher !== 'object')
        return false;
    if (!c.database || typeof c.database !== 'object')
        return false;
    if (typeof c.version !== 'string')
        return false;
    if (typeof c.updatedAt !== 'number')
        return false;
    return true;
}
function validatePathConfig(path) {
    if (typeof path !== 'object' || path === null)
        return false;
    const p = path;
    if (typeof p.id !== 'string')
        return false;
    if (typeof p.path !== 'string')
        return false;
    if (p.type !== 'default' && p.type !== 'custom')
        return false;
    if (typeof p.enabled !== 'boolean')
        return false;
    if (typeof p.createdAt !== 'number')
        return false;
    return true;
}
//# sourceMappingURL=schema.js.map