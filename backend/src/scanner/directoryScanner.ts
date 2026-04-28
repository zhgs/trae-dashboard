import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { createHash } from 'crypto';
import { WorkspaceInfo, ScanResult } from '../types';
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

export class DirectoryScanner {
    private logger: Logger | null = null;

    setLogger(logger: Logger): void {
        this.logger = logger;
    }

    async scanPath(
        rootPath: string,
        options: ScanOptions = {}
    ): Promise<ScanResult> {
        const startTime = Date.now();
        const expandedPath = this.expandTilde(rootPath);

        this.logger?.info('scanner', 'Starting scan', { path: expandedPath });

        if (!fs.existsSync(expandedPath)) {
            this.logger?.warn('scanner', 'Path does not exist', { path: expandedPath });
            return {
                workspaces: [],
                skipped: [{ path: expandedPath, reason: 'Path does not exist' }],
                totalCount: 0,
                errorCount: 1,
                duration: Date.now() - startTime,
            };
        }

        try {
            const workspaceDirs = this.findWorkspaceDirectories(expandedPath);

            this.logger?.info('scanner', 'Found workspace directories', {
                count: workspaceDirs.length,
                rootPath: expandedPath,
            });

            const workspaces: WorkspaceInfo[] = [];
            const skipped: { path: string; reason: string }[] = [];
            let processed = 0;

            for (const workspaceDir of workspaceDirs) {
                try {
                    const dbPath = path.join(workspaceDir, 'state.vscdb');

                    if (!fs.existsSync(dbPath)) {
                        skipped.push({ path: workspaceDir, reason: 'No state.vscdb found' });
                        continue;
                    }

                    const projectName = await this.inferProjectName(workspaceDir);
                    const stats = fs.statSync(dbPath);
                    const workspaceId = this.generateWorkspaceId(workspaceDir);

                    const workspaceInfo: WorkspaceInfo = {
                        workspaceId,
                        path: workspaceDir,
                        dbPath,
                        projectName,
                        lastModified: stats.mtimeMs,
                        size: stats.size,
                        isNew: false,
                    };

                    workspaces.push(workspaceInfo);

                    if (options.onProgress) {
                        processed++;
                        options.onProgress({
                            current: processed,
                            total: workspaceDirs.length,
                            currentPath: workspaceDir,
                            workspace: {
                                id: workspaceId,
                                path: workspaceDir,
                                projectName,
                            },
                        });
                    }
                } catch (e: any) {
                    this.logger?.error('scanner', 'Failed to process workspace', {
                        path: workspaceDir,
                        error: e.message,
                    });
                    skipped.push({ path: workspaceDir, reason: e.message });
                }
            }

            const duration = Date.now() - startTime;

            this.logger?.info('scanner', 'Scan completed', {
                workspacesFound: workspaces.length,
                skipped: skipped.length,
                duration,
            });

            return {
                workspaces,
                skipped,
                totalCount: workspaces.length,
                errorCount: skipped.length,
                duration,
            };
        } catch (e: any) {
            this.logger?.error('scanner', 'Scan failed', {
                path: expandedPath,
                error: e.message,
            });
            return {
                workspaces: [],
                skipped: [{ path: expandedPath, reason: e.message }],
                totalCount: 0,
                errorCount: 1,
                duration: Date.now() - startTime,
            };
        }
    }

    async scanPaths(
        paths: string[],
        options: ScanOptions = {}
    ): Promise<ScanResult> {
        const startTime = Date.now();
        const allWorkspaces: WorkspaceInfo[] = [];
        const allSkipped: { path: string; reason: string }[] = [];

        for (const rootPath of paths) {
            const result = await this.scanPath(rootPath, options);
            allWorkspaces.push(...result.workspaces);
            allSkipped.push(...result.skipped);
        }

        return {
            workspaces: allWorkspaces,
            skipped: allSkipped,
            totalCount: allWorkspaces.length,
            errorCount: allSkipped.length,
            duration: Date.now() - startTime,
        };
    }

    private findWorkspaceDirectories(rootPath: string): string[] {
        const workspaceDirs: string[] = [];

        try {
            const entries = fs.readdirSync(rootPath, { withFileTypes: true });

            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const workspaceDir = path.join(rootPath, entry.name);
                    const dbPath = path.join(workspaceDir, 'state.vscdb');

                    if (fs.existsSync(dbPath)) {
                        workspaceDirs.push(workspaceDir);
                    } else {
                        const subEntries = fs.readdirSync(workspaceDir, { withFileTypes: true });
                        for (const subEntry of subEntries) {
                            if (subEntry.isDirectory()) {
                                const subWorkspaceDir = path.join(workspaceDir, subEntry.name);
                                const subDbPath = path.join(subWorkspaceDir, 'state.vscdb');
                                if (fs.existsSync(subDbPath)) {
                                    workspaceDirs.push(subWorkspaceDir);
                                }
                            }
                        }
                    }
                }
            }
        } catch (e) {
            this.logger?.error('scanner', 'Failed to find workspace directories', {
                rootPath,
                error: e,
            });
        }

        return workspaceDirs;
    }

    async validateWorkspace(workspacePath: string): Promise<{
        valid: boolean;
        dbPath?: string;
        error?: string;
    }> {
        try {
            const expandedPath = this.expandTilde(workspacePath);

            if (!fs.existsSync(expandedPath)) {
                return { valid: false, error: 'Path does not exist' };
            }

            const stats = fs.statSync(expandedPath);
            if (!stats.isDirectory()) {
                return { valid: false, error: 'Path is not a directory' };
            }

            const dbPath = path.join(expandedPath, 'state.vscdb');
            if (!fs.existsSync(dbPath)) {
                return { valid: false, error: 'No state.vscdb found in directory' };
            }

            try {
                fs.accessSync(dbPath, fs.constants.R_OK);
            } catch {
                return { valid: false, error: 'Database file is not readable' };
            }

            return { valid: true, dbPath };
        } catch (e: any) {
            return { valid: false, error: e.message };
        }
    }

    async inferProjectName(workspacePath: string): Promise<string> {
        const packageJsonPath = path.join(workspacePath, '..', '..', 'package.json');
        if (fs.existsSync(packageJsonPath)) {
            try {
                const content = fs.readFileSync(packageJsonPath, 'utf-8');
                const pkg = JSON.parse(content);
                if (pkg.name) {
                    return pkg.name;
                }
            } catch {
                // Ignore parsing errors
            }
        }

        const parentDir = path.dirname(workspacePath);
        const parentName = path.basename(parentDir);

        const hashPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$|^[a-f0-9]{32}$/i;
        if (hashPattern.test(parentName)) {
            const grandParentDir = path.dirname(parentDir);
            const grandParentName = path.basename(grandParentDir);
            if (!hashPattern.test(grandParentName)) {
                return grandParentName;
            }
            return 'Unknown Project';
        }

        return parentName;
    }

    generateWorkspaceId(workspacePath: string): string {
        const hash = createHash('sha256');
        hash.update(workspacePath);
        return hash.digest('hex').substring(0, 16);
    }

    private expandTilde(pathStr: string): string {
        if (pathStr.startsWith('~/') || pathStr === '~') {
            const home = os.homedir();
            return path.join(home, pathStr.slice(2));
        }
        return pathStr;
    }
}
