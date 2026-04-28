export interface PathConfig {
    id: string;
    path: string;
    type: 'default' | 'custom';
    enabled: boolean;
    createdAt: number;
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
export interface ScanResult {
    workspaces: WorkspaceInfo[];
    skipped: {
        path: string;
        reason: string;
    }[];
    totalCount: number;
    errorCount: number;
    duration: number;
}
export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
    idx: number;
    metadata?: Record<string, any>;
}
export interface ParsedConversation {
    conversationId: string;
    workspaceId: string;
    projectName: string;
    workspacePath: string;
    title?: string;
    createdAt: number;
    updatedAt: number;
    messageCount: number;
    messages: Message[];
    rawKey?: string;
    rawData?: string;
    contentHash: string;
}
export interface WorkspaceRecord {
    id: string;
    path: string;
    project_name: string | null;
    db_path: string;
    last_scanned_at: number | null;
    last_modified_at: number | null;
    is_enabled: number;
    created_at: number;
    updated_at: number;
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
    raw_data: string | null;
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
export interface MessageRecord {
    id: string;
    conversation_id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
    idx: number;
    metadata: string;
}
export interface LogEntry {
    id: number;
    timestamp: number;
    level: 'debug' | 'info' | 'warn' | 'error';
    module: string;
    message: string;
    details?: string;
    created_at: number;
}
export interface BackupInfo {
    id: string;
    name: string;
    file_path: string;
    size: number;
    description?: string;
    created_at: number;
}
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
//# sourceMappingURL=index.d.ts.map