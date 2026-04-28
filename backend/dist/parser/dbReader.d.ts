import { RawItemTableRow } from './types';
import { Logger } from '../logger';
export declare class DbReader {
    private db;
    private dbPath;
    private logger;
    constructor(dbPath: string);
    setLogger(logger: Logger): void;
    openReadonly(): Promise<void>;
    close(): void;
    getAllKeys(): Promise<string[]>;
    getChatKeys(): Promise<string[]>;
    isValidChatKey(key: string): boolean;
    isSessionStorageKey(key: string): boolean;
    isSessionAgentMapKey(key: string): boolean;
    isSessionRelationKey(key: string): boolean;
    isInputHistoryKey(key: string): boolean;
    getItem(key: string): Promise<RawItemTableRow | null>;
    getAllItems(): Promise<RawItemTableRow[]>;
    validateJSON(jsonStr: string): boolean;
}
//# sourceMappingURL=dbReader.d.ts.map