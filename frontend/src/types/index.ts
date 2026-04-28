export interface ApiSuccessResponse<T> {
    success: true;
    data: T;
}

export interface ApiErrorResponse {
    success: false;
    error: {
        code: string;
        message: string;
        details?: any;
    };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface PathConfig {
    id: string;
    path: string;
    type: 'default' | 'custom';
    enabled: boolean;
    createdAt: number;
    validation?: PathValidationResult;
}

export interface WatcherConfig {
    enabled: boolean;
    usePolling: boolean;
    pollingInterval: number;
}

export interface DatabaseConfig {
    backupOnStart: boolean;
    autoBackupInterval: number;
}

export interface AppConfig {
    paths: PathConfig[];
    watcher: WatcherConfig;
    database: DatabaseConfig;
    version: string;
    updatedAt: number;
    autoDiscoverDefaultPaths?: boolean;
    databasePath?: string;
    scanConcurrency?: number;
    watcherEnabled?: boolean;
    watcherPollingInterval?: number;
    watcherDebounceMs?: number;
    autoSyncOnChange?: boolean;
    logLevel?: string;
    logRetentionDays?: number;
}

export interface PathValidationResult {
    valid: boolean;
    isValid?: boolean;
    exists: boolean;
    readable: boolean;
    hasWorkspaces: boolean;
    workspaces?: { path: string; workspaceId: string }[];
    workspaceCount?: number;
    error?: string;
}

export interface WorkspaceInfo {
    workspaceId: string;
    path: string;
    dbPath: string;
    projectName: string;
    lastModified: number;
    size: number;
    isNew: boolean;
}

export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
    idx: number;
    metadata?: Record<string, any>;
}

export interface ConversationRecord {
    id: string;
    workspace_id: string;
    project_name: string | null;
    workspace_path: string | null;
    title: string | null;
    created_at: number;
    updated_at: number;
    message_count: number;
    is_favorite: number;
    tags: string;
    raw_key: string | null;
    content_hash: string | null;
    parsed_at: number;
    last_synced_at: number | null;
}

export interface ConversationListItem {
    id: string;
    workspaceId: string;
    projectName: string | null;
    workspacePath: string | null;
    title: string | null;
    createdAt: number;
    updatedAt: number;
    messageCount: number;
    isFavorite: boolean;
    tags: string[];
    preview?: string;
}

export interface ConversationDetail {
    conversation: ConversationRecord;
    messages: Message[];
    navigation?: {
        prevId?: string;
        nextId?: string;
    };
}

export interface DashboardStats {
    totalConversations: number;
    totalMessages: number;
    totalWorkspaces: number;
    favoriteCount: number;
    tagCount: number;
    lastParsedAt: number | null;
}

export interface SearchResultItem {
    id: string;
    projectName: string | null;
    title: string | null;
    createdAt: number;
    updatedAt: number;
    messageCount: number;
    isFavorite: boolean;
    tags: string[];
    preview?: string;
    snippet?: string;
    matchScore?: number;
    matchedMessages: {
        index: number;
        role: string;
        content: string;
        snippet: string;
    }[];
}

export interface BackupInfo {
    id: string;
    name: string;
    file_path: string;
    size: number;
    description?: string;
    created_at: number;
}

export interface ScanState {
    status: 'idle' | 'running' | 'completed' | 'error';
    progress: { current: number; total: number };
    results?: {
        totalWorkspaces: number;
        completedWorkspaces: number;
        totalConversations: number;
        newConversations: number;
        updatedConversations: number;
        skippedFiles: number;
        errors: number;
    };
    error?: string;
    startedAt?: number;
    completedAt?: number;
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
    id: number;
    timestamp: number;
    level: LogLevel;
    module: string;
    message: string;
    details?: string;
    created_at: number;
}
