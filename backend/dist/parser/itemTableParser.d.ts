import { ParsedConversation, RawItemTableRow, WorkspaceInfo } from './types';
import { Logger } from '../logger';
interface InputHistoryItem {
    inputText: string;
    parsedQuery?: any[];
    multiMedia?: any[];
}
interface SoloTaskSummary {
    taskId: string;
    title: string;
    createdAt: number;
    updatedAt: number;
}
export declare class ItemTableParser {
    private logger;
    private fieldMapping;
    private messageMapping;
    setLogger(logger: Logger): void;
    isIcubeAgentStorageKey(key: string): boolean;
    isSessionAgentMapKey(key: string): boolean;
    isInputHistoryKey(key: string): boolean;
    isSoloTasksKey(key: string): boolean;
    isSoloTaskDetailKey(key: string): boolean;
    isAiConversationKey(key: string): boolean;
    extractTaskIdFromSoloKey(key: string): string | null;
    extractConvIdFromAiConversationKey(key: string): string | null;
    parseSoloTaskDetail(value: string, workspaceInfo: WorkspaceInfo, rawKey: string): ParsedConversation | null;
    parseSoloTasks(value: string, workspaceInfo: WorkspaceInfo): {
        taskIds: string[];
        summaries: SoloTaskSummary[];
    };
    parseIcubeAgentStorage(value: string, workspaceInfo: WorkspaceInfo, sessionAgentMap?: Record<string, string>, inputHistory?: InputHistoryItem[]): ParsedConversation[];
    private extractMessagesFromArray;
    private createMessagesFromInputHistory;
    private generateTitleFromSession;
    parseKeyValue(key: string, value: string, workspaceInfo: WorkspaceInfo): ParsedConversation | null;
    parseAll(workspaceInfo: WorkspaceInfo, items: RawItemTableRow[], options?: {
        onProgress?: (current: number, total: number) => void;
    }): Promise<{
        conversations: ParsedConversation[];
        errors: {
            key: string;
            error: string;
        }[];
    }>;
    private extractField;
    private getNestedValue;
    private extractTimestamp;
    private extractMessages;
    private parseRole;
    private extractMetadata;
    private extractIdFromKey;
    private extractTitleFromMessages;
    private generateContentHash;
}
export {};
//# sourceMappingURL=itemTableParser.d.ts.map