import Database from 'better-sqlite3';
import { ParsedConversation, ConversationRecord, WorkspaceRecord, Message, PaginatedResponse } from '../types';
import { Logger } from '../logger';
export interface ConversationQueryOptions {
    page?: number;
    pageSize?: number;
    workspaceId?: string;
    projectName?: string;
    isFavorite?: boolean;
    tags?: string[];
    startDate?: number;
    endDate?: number;
    sortBy?: 'created_at' | 'updated_at' | 'message_count';
    sortOrder?: 'asc' | 'desc';
    searchKeyword?: string;
}
export declare class ConversationStore {
    private db;
    private logger;
    constructor(db: Database.Database);
    setLogger(logger: Logger): void;
    saveConversation(conv: ParsedConversation): Promise<string>;
    saveConversations(conversations: ParsedConversation[]): Promise<{
        success: number;
        skipped: number;
        errors: string[];
    }>;
    getConversations(options: ConversationQueryOptions): Promise<PaginatedResponse<ConversationRecord & {
        preview?: string;
    }>>;
    getConversation(id: string): Promise<{
        conversation: ConversationRecord;
        messages: Message[];
    } | null>;
    setFavorite(id: string, isFavorite: boolean): Promise<boolean>;
    setTags(id: string, tags: string[]): Promise<boolean>;
    isDuplicate(contentHash: string): Promise<boolean>;
    getStats(): Promise<{
        totalConversations: number;
        totalMessages: number;
        totalWorkspaces: number;
        favoriteCount: number;
        tagCount: number;
        lastParsedAt: number | null;
    }>;
    saveWorkspace(workspace: {
        id: string;
        path: string;
        projectName: string | null;
        dbPath: string;
        lastModified: number;
    }): Promise<void>;
    getWorkspaces(): Promise<WorkspaceRecord[]>;
    updateWorkspaceScanTime(workspaceId: string): Promise<void>;
}
//# sourceMappingURL=conversationStore.d.ts.map