import { Router } from 'express';
import { ConfigManager } from '../config';
import { DirectoryScanner } from '../scanner';
import { ConversationStore, MessageStore } from '../store';
import { Logger } from '../logger';
export declare function createScanRouter(configManager: ConfigManager, scanner: DirectoryScanner, conversationStore: ConversationStore, messageStore: MessageStore, logger?: Logger): Router;
//# sourceMappingURL=scan.d.ts.map