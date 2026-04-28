export interface RawItemTableRow {
    key: string;
    value: string;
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
export interface WorkspaceInfo {
    workspaceId: string;
    path: string;
    dbPath: string;
    projectName: string;
    lastModified: number;
    size: number;
    isNew: boolean;
}
//# sourceMappingURL=types.d.ts.map