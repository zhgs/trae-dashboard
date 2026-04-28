import Database from 'better-sqlite3';
import { ConversationRecord } from '../types';
import { Logger } from '../logger';
export interface SearchOptions {
    workspaceId?: string;
    isFavorite?: boolean;
    startDate?: number;
    endDate?: number;
    page?: number;
    pageSize?: number;
    highlight?: boolean;
    snippetLength?: number;
}
export interface SearchResult {
    id: string;
    projectName: string | null;
    title: string | null;
    createdAt: number;
    updatedAt: number;
    messageCount: number;
    isFavorite: boolean;
    tags: string[];
    snippet?: string;
    matchScore?: number;
    matchedMessages: {
        index: number;
        role: string;
        content: string;
        snippet: string;
    }[];
}
export declare class SearchStore {
    private db;
    private logger;
    constructor(db: Database.Database);
    setLogger(logger: Logger): void;
    search(query: string, options?: SearchOptions): Promise<{
        items: (ConversationRecord & {
            snippet?: string;
            matchScore?: number;
        })[];
        total: number;
        searchTime: number;
    }>;
    searchWithMatches(query: string, options?: SearchOptions): Promise<{
        items: SearchResult[];
        total: number;
        searchTime: number;
    }>;
    private findMatchingMessages;
    private extractSnippet;
    getTopProjects(limit?: number): Promise<{
        name: string;
        count: number;
        workspaceId?: string;
    }[]>;
    getTopTags(limit?: number): Promise<{
        name: string;
        count: number;
    }[]>;
    getAllTags(): Promise<{
        name: string;
        count: number;
    }[]>;
    rebuildFTSIndex(): Promise<void>;
}
//# sourceMappingURL=searchStore.d.ts.map