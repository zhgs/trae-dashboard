import { AppConfig } from '../types';
export declare class ConfigManager {
    private configPath;
    private config;
    private configLock;
    constructor(dataDir: string);
    private ensureDataDir;
    load(): Promise<AppConfig>;
    save(updates: Partial<AppConfig>): Promise<void>;
    private createDefaultConfig;
    private getDefaultPlatformPath;
    getDefaultPaths(): {
        windows: string;
        mac: string;
        linux: string;
    };
    getCurrentPlatformPaths(): string[];
    addCustomPath(customPath: string): Promise<string>;
    removeCustomPath(pathId: string): Promise<boolean>;
    togglePath(pathId: string, enabled: boolean): Promise<boolean>;
    validatePath(pathToValidate: string): Promise<{
        valid: boolean;
        exists: boolean;
        readable: boolean;
        hasWorkspaces: boolean;
        workspaceCount?: number;
        error?: string;
    }>;
    private expandTilde;
    private findWorkspaces;
}
//# sourceMappingURL=configManager.d.ts.map