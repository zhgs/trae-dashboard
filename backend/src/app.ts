import express, { Express, Request, Response, NextFunction } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { setupCors } from './middleware/cors';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
    createConfigRouter,
    createScanRouter,
    createConversationsRouter,
    createSearchRouter,
    createStatsRouter,
    createBackupRouter,
    createLogsRouter,
} from './routes';
import { ConfigManager } from './config';
import { DirectoryScanner } from './scanner';
import {
    DatabaseManager,
    ConversationStore,
    MessageStore,
    SearchStore,
    BackupManager,
} from './store';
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

export async function createApp(deps: AppDependencies): Promise<Express> {
    const app = express();

    setupCors(app);

    app.use(express.json({ limit: '50mb' }));
    app.use(express.urlencoded({ extended: true, limit: '50mb' }));

    app.use((req: Request, res: Response, next: NextFunction) => {
        deps.logger.debug('api', 'Request received', {
            method: req.method,
            path: req.path,
            ip: req.ip,
        });
        next();
    });

    const apiRouter = express.Router();

    apiRouter.use('/config', createConfigRouter(deps.configManager, deps.logger));
    apiRouter.use('/scan', createScanRouter(
        deps.configManager,
        deps.scanner,
        deps.conversationStore,
        deps.messageStore,
        deps.logger
    ));
    apiRouter.use('/conversations', createConversationsRouter(deps.conversationStore, deps.logger));
    apiRouter.use('/search', createSearchRouter(deps.searchStore, deps.conversationStore, deps.logger));
    apiRouter.use('/stats', createStatsRouter(deps.conversationStore, deps.searchStore, deps.logger));
    apiRouter.use('/backup', createBackupRouter(deps.backupManager, deps.logger));
    apiRouter.use('/logs', createLogsRouter(deps.logger, deps.logger));

    apiRouter.get('/health', (req: Request, res: Response) => {
        res.json({
            success: true,
            data: {
                status: 'ok',
                timestamp: Date.now(),
                version: '1.0.0',
            },
        });
    });

    app.use('/api', apiRouter);

    const frontendDir = path.join(__dirname, '../../frontend/dist');
    if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendDir)) {
        app.use(express.static(frontendDir));

        app.get('*', (req: Request, res: Response) => {
            res.sendFile(path.join(frontendDir, 'index.html'));
        });
    }

    app.use(notFoundHandler);
    app.use(errorHandler(deps.logger));

    return app;
}
