import { Express } from 'express';
import { ConfigManager } from './config';
import { DirectoryScanner } from './scanner';
import { DatabaseManager, ConversationStore, MessageStore, SearchStore, BackupManager } from './store';
import { Logger } from './logger';
export interface AppDependencies {
    dataDir: string;
    dbPath: string;
    configManager: ConfigManager;
    databaseManager: DatabaseManager;
    logger: Logger;
    conversationStore: ConversationStore;
    messageStore: MessageStore;
    searchStore: SearchStore;
    backupManager: BackupManager;
    scanner: DirectoryScanner;
}
export declare function createApp(deps: AppDependencies): Promise<Express>;
//# sourceMappingURL=app.d.ts.map