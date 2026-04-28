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
exports.ConfigManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const uuid_1 = require("uuid");
const defaults_1 = require("./defaults");
const schema_1 = require("./schema");
class ConfigManager {
    configPath;
    config = null;
    configLock = false;
    constructor(dataDir) {
        this.configPath = path.join(dataDir, 'config.json');
        this.ensureDataDir(dataDir);
    }
    ensureDataDir(dir) {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        const backupsDir = path.join(dir, 'backups');
        const logsDir = path.join(dir, 'logs');
        if (!fs.existsSync(backupsDir))
            fs.mkdirSync(backupsDir, { recursive: true });
        if (!fs.existsSync(logsDir))
            fs.mkdirSync(logsDir, { recursive: true });
    }
    async load() {
        if (this.config) {
            return this.config;
        }
        if (fs.existsSync(this.configPath)) {
            try {
                const content = fs.readFileSync(this.configPath, 'utf-8');
                const parsed = JSON.parse(content);
                if ((0, schema_1.validateConfig)(parsed)) {
                    this.config = parsed;
                    return this.config;
                }
            }
            catch (e) {
                console.warn('Failed to load config, using defaults:', e);
            }
        }
        const defaultConfig = await this.createDefaultConfig();
        this.config = defaultConfig;
        await this.save(defaultConfig);
        return this.config;
    }
    async save(updates) {
        while (this.configLock) {
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        this.configLock = true;
        try {
            const currentConfig = this.config || await this.load();
            const newConfig = {
                ...currentConfig,
                ...updates,
                updatedAt: Date.now(),
            };
            fs.writeFileSync(this.configPath, JSON.stringify(newConfig, null, 2), 'utf-8');
            this.config = newConfig;
        }
        finally {
            this.configLock = false;
        }
    }
    async createDefaultConfig() {
        const defaultPath = this.getDefaultPlatformPath();
        const paths = [];
        if (defaultPath) {
            const validation = await this.validatePath(defaultPath);
            paths.push({
                id: (0, uuid_1.v4)(),
                path: defaultPath,
                type: 'default',
                enabled: validation.valid,
                createdAt: Date.now(),
            });
        }
        return {
            ...defaults_1.DEFAULT_CONFIG,
            paths,
            updatedAt: Date.now(),
        };
    }
    getDefaultPlatformPath() {
        const platform = os.platform();
        if (platform === 'darwin') {
            const home = os.homedir();
            return path.join(home, 'Library/Application Support/Trae CN/User/workspaceStorage');
        }
        else if (platform === 'win32') {
            const appData = process.env.APPDATA;
            if (appData) {
                return path.join(appData, 'Trae CN', 'User', 'workspaceStorage');
            }
        }
        else if (platform === 'linux') {
            const home = os.homedir();
            return path.join(home, '.config/Trae CN/User/workspaceStorage');
        }
        return null;
    }
    getDefaultPaths() {
        return {
            windows: defaults_1.DEFAULT_PATHS.windows,
            mac: defaults_1.DEFAULT_PATHS.darwin,
            linux: defaults_1.DEFAULT_PATHS.linux,
        };
    }
    getCurrentPlatformPaths() {
        const defaultPath = this.getDefaultPlatformPath();
        return defaultPath ? [defaultPath] : [];
    }
    async addCustomPath(customPath) {
        const config = await this.load();
        const validation = await this.validatePath(customPath);
        if (!validation.valid) {
            throw new Error(validation.error || 'Path is invalid');
        }
        const existing = config.paths.find(p => p.path === customPath);
        if (existing) {
            throw new Error('Path already exists');
        }
        const newPath = {
            id: (0, uuid_1.v4)(),
            path: customPath,
            type: 'custom',
            enabled: true,
            createdAt: Date.now(),
        };
        await this.save({
            paths: [...config.paths, newPath],
        });
        return newPath.id;
    }
    async removeCustomPath(pathId) {
        const config = await this.load();
        const pathConfig = config.paths.find(p => p.id === pathId);
        if (!pathConfig) {
            return false;
        }
        if (pathConfig.type === 'default') {
            throw new Error('Cannot remove default path');
        }
        await this.save({
            paths: config.paths.filter(p => p.id !== pathId),
        });
        return true;
    }
    async togglePath(pathId, enabled) {
        const config = await this.load();
        const pathIndex = config.paths.findIndex(p => p.id === pathId);
        if (pathIndex === -1) {
            return false;
        }
        const newPaths = [...config.paths];
        newPaths[pathIndex] = {
            ...newPaths[pathIndex],
            enabled,
        };
        await this.save({ paths: newPaths });
        return true;
    }
    async validatePath(pathToValidate) {
        try {
            const expandedPath = this.expandTilde(pathToValidate);
            if (!fs.existsSync(expandedPath)) {
                return {
                    valid: false,
                    exists: false,
                    readable: false,
                    hasWorkspaces: false,
                    error: 'Path does not exist',
                };
            }
            const stats = fs.statSync(expandedPath);
            if (!stats.isDirectory()) {
                return {
                    valid: false,
                    exists: true,
                    readable: true,
                    hasWorkspaces: false,
                    error: 'Path is not a directory',
                };
            }
            try {
                fs.accessSync(expandedPath, fs.constants.R_OK);
            }
            catch {
                return {
                    valid: false,
                    exists: true,
                    readable: false,
                    hasWorkspaces: false,
                    error: 'Path is not readable',
                };
            }
            const workspaces = this.findWorkspaces(expandedPath);
            return {
                valid: true,
                exists: true,
                readable: true,
                hasWorkspaces: workspaces.length > 0,
                workspaceCount: workspaces.length,
            };
        }
        catch (e) {
            return {
                valid: false,
                exists: false,
                readable: false,
                hasWorkspaces: false,
                error: e.message || 'Unknown error',
            };
        }
    }
    expandTilde(pathStr) {
        if (pathStr.startsWith('~/') || pathStr === '~') {
            const home = os.homedir();
            return path.join(home, pathStr.slice(2));
        }
        return pathStr;
    }
    findWorkspaces(rootPath) {
        const workspaces = [];
        try {
            const entries = fs.readdirSync(rootPath, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const workspacePath = path.join(rootPath, entry.name);
                    const dbPath = path.join(workspacePath, 'state.vscdb');
                    if (fs.existsSync(dbPath)) {
                        workspaces.push(workspacePath);
                    }
                }
            }
        }
        catch (e) {
            console.error('Error finding workspaces:', e);
        }
        return workspaces;
    }
}
exports.ConfigManager = ConfigManager;
//# sourceMappingURL=configManager.js.map