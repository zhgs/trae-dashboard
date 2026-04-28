import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { AppConfig, PathConfig } from '../types';
import { DEFAULT_CONFIG, DEFAULT_PATHS } from './defaults';
import { validateConfig } from './schema';

export class ConfigManager {
    private configPath: string;
    private config: AppConfig | null = null;
    private configLock = false;

    constructor(dataDir: string) {
        this.configPath = path.join(dataDir, 'config.json');
        this.ensureDataDir(dataDir);
    }

    private ensureDataDir(dir: string): void {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        const backupsDir = path.join(dir, 'backups');
        const logsDir = path.join(dir, 'logs');
        if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });
        if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
    }

    async load(): Promise<AppConfig> {
        if (this.config) {
            return this.config;
        }

        if (fs.existsSync(this.configPath)) {
            try {
                const content = fs.readFileSync(this.configPath, 'utf-8');
                const parsed = JSON.parse(content);

                if (validateConfig(parsed)) {
                    this.config = parsed;
                    return this.config;
                }
            } catch (e) {
                console.warn('Failed to load config, using defaults:', e);
            }
        }

        const defaultConfig = await this.createDefaultConfig();
        this.config = defaultConfig;
        await this.save(defaultConfig);
        return this.config;
    }

    async save(updates: Partial<AppConfig>): Promise<void> {
        while (this.configLock) {
            await new Promise(resolve => setTimeout(resolve, 50));
        }

        this.configLock = true;
        try {
            const currentConfig = this.config || await this.load();
            const newConfig: AppConfig = {
                ...currentConfig,
                ...updates,
                updatedAt: Date.now(),
            };

            fs.writeFileSync(
                this.configPath,
                JSON.stringify(newConfig, null, 2),
                'utf-8'
            );
            this.config = newConfig;
        } finally {
            this.configLock = false;
        }
    }

    private async createDefaultConfig(): Promise<AppConfig> {
        const defaultPath = this.getDefaultPlatformPath();
        const paths: PathConfig[] = [];

        if (defaultPath) {
            const validation = await this.validatePath(defaultPath);
            paths.push({
                id: uuidv4(),
                path: defaultPath,
                type: 'default',
                enabled: validation.valid,
                createdAt: Date.now(),
            });
        }

        return {
            ...DEFAULT_CONFIG,
            paths,
            updatedAt: Date.now(),
        };
    }

    private getDefaultPlatformPath(): string | null {
        const platform = os.platform();

        if (platform === 'darwin') {
            const home = os.homedir();
            return path.join(home, 'Library/Application Support/Trae CN/User/workspaceStorage');
        } else if (platform === 'win32') {
            const appData = process.env.APPDATA;
            if (appData) {
                return path.join(appData, 'Trae CN', 'User', 'workspaceStorage');
            }
        } else if (platform === 'linux') {
            const home = os.homedir();
            return path.join(home, '.config/Trae CN/User/workspaceStorage');
        }

        return null;
    }

    getDefaultPaths(): { windows: string; mac: string; linux: string } {
        return {
            windows: DEFAULT_PATHS.windows,
            mac: DEFAULT_PATHS.darwin,
            linux: DEFAULT_PATHS.linux,
        };
    }

    getCurrentPlatformPaths(): string[] {
        const defaultPath = this.getDefaultPlatformPath();
        return defaultPath ? [defaultPath] : [];
    }

    async addCustomPath(customPath: string): Promise<string> {
        const config = await this.load();
        const validation = await this.validatePath(customPath);

        if (!validation.valid) {
            throw new Error(validation.error || 'Path is invalid');
        }

        const existing = config.paths.find(p => p.path === customPath);
        if (existing) {
            throw new Error('Path already exists');
        }

        const newPath: PathConfig = {
            id: uuidv4(),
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

    async removeCustomPath(pathId: string): Promise<boolean> {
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

    async togglePath(pathId: string, enabled: boolean): Promise<boolean> {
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

    async validatePath(
        pathToValidate: string
    ): Promise<{
        valid: boolean;
        exists: boolean;
        readable: boolean;
        hasWorkspaces: boolean;
        workspaceCount?: number;
        error?: string;
    }> {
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
            } catch {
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
        } catch (e: any) {
            return {
                valid: false,
                exists: false,
                readable: false,
                hasWorkspaces: false,
                error: e.message || 'Unknown error',
            };
        }
    }

    private expandTilde(pathStr: string): string {
        if (pathStr.startsWith('~/') || pathStr === '~') {
            const home = os.homedir();
            return path.join(home, pathStr.slice(2));
        }
        return pathStr;
    }

    private findWorkspaces(rootPath: string): string[] {
        const workspaces: string[] = [];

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
        } catch (e) {
            console.error('Error finding workspaces:', e);
        }

        return workspaces;
    }
}
