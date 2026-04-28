import { ParsedConversation, WorkspaceInfo } from './types';
import { Logger } from '../logger';
export interface ParseProgress {
    current: number;
    total: number;
    currentKey: string;
}
export declare class StateDbParser {
    private dbReader;
    private itemParser;
    private dbPath;
    private logger;
    constructor(dbPath: string);
    setLogger(logger: Logger): void;
    openReadonly(): Promise<void>;
    close(): void;
    getAllKeys(): Promise<string[]>;
    getChatKeys(): Promise<string[]>;
    isValidChatKey(key: string): boolean;
    parseKeyValue(key: string, workspaceInfo: WorkspaceInfo): Promise<ParsedConversation | null>;
    parseAll(workspaceInfo: WorkspaceInfo, options?: {
        onProgress?: (progress: ParseProgress) => void;
        keys?: string[];
    }): Promise<{
        conversations: ParsedConversation[];
        errors: {
            key: string;
            error: string;
        }[];
    }>;
    validateJSON(jsonStr: string): boolean;
}
//# sourceMappingURL=index.d.ts.map