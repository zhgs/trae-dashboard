import { ScanResult } from '../types';
import { Logger } from '../logger';
export interface ScanProgress {
    current: number;
    total: number;
    currentPath: string;
    workspace?: {
        id: string;
        path: string;
        projectName: string;
    };
}
export interface ScanOptions {
    onProgress?: (progress: ScanProgress) => void;
    skipExisting?: boolean;
    concurrent?: number;
}
export declare class DirectoryScanner {
    private logger;
    setLogger(logger: Logger): void;
    scanPath(rootPath: string, options?: ScanOptions): Promise<ScanResult>;
    scanPaths(paths: string[], options?: ScanOptions): Promise<ScanResult>;
    private findWorkspaceDirectories;
    validateWorkspace(workspacePath: string): Promise<{
        valid: boolean;
        dbPath?: string;
        error?: string;
    }>;
    inferProjectName(workspacePath: string): Promise<string>;
    generateWorkspaceId(workspacePath: string): string;
    private expandTilde;
}
//# sourceMappingURL=directoryScanner.d.ts.map