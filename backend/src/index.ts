import * as path from 'path';
import { createApp, AppDependencies } from './app';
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

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8081;
const DATA_DIR = path.join(__dirname, '../data');

async function bootstrap(): Promise<void> {
    console.log('[INFO] Trae Dashboard Backend - Starting...');
    console.log('[INFO] Data directory:', DATA_DIR);

    const configManager = new ConfigManager(DATA_DIR);
    const databaseManager = new DatabaseManager(DATA_DIR);

    await databaseManager.init();
    const db = databaseManager.getDb();

    const logger = new Logger(db);
    logger.setLevel('debug');

    const conversationStore = new ConversationStore(db);
    const messageStore = new MessageStore(db);
    const searchStore = new SearchStore(db);
    const backupManager = new BackupManager(db, path.join(DATA_DIR, 'app.db'), DATA_DIR);
    const scanner = new DirectoryScanner();

    databaseManager.setLogger(logger);
    conversationStore.setLogger(logger);
    messageStore.setLogger(logger);
    searchStore.setLogger(logger);
    backupManager.setLogger(logger);
    scanner.setLogger(logger);

    const deps: AppDependencies = {
        dataDir: DATA_DIR,
        dbPath: path.join(DATA_DIR, 'app.db'),
        configManager,
        databaseManager,
        logger,
        conversationStore,
        messageStore,
        searchStore,
        backupManager,
        scanner,
    };

    const config = await configManager.load();
    logger.info('system', 'Config loaded', {
        paths: config.paths.length,
        watcherEnabled: config.watcher.enabled,
    });

    const app = await createApp(deps);

    const server = app.listen(PORT, () => {
        console.log(`[INFO] Server running on http://localhost:${PORT}`);
        console.log(`[INFO] API available at http://localhost:${PORT}/api`);
        logger.info('system', 'Server started', { port: PORT });
    });

    process.on('SIGINT', async () => {
        console.log('\n[INFO] Shutting down...');
        logger.info('system', 'Shutting down server');

        server.close(() => {
            console.log('[INFO] Server closed');
        });

        await databaseManager.close();
        logger.info('system', 'Database closed');

        process.exit(0);
    });

    process.on('SIGTERM', async () => {
        console.log('\n[INFO] Received SIGTERM, shutting down...');
        logger.info('system', 'Received SIGTERM, shutting down');

        server.close(() => {
            console.log('[INFO] Server closed');
        });

        await databaseManager.close();
        process.exit(0);
    });

    process.on('uncaughtException', (err) => {
        console.error('[ERROR] Uncaught exception:', err);
        logger.error('system', 'Uncaught exception', {
            message: err.message,
            stack: err.stack,
        });
    });

    process.on('unhandledRejection', (reason, promise) => {
        console.error('[ERROR] Unhandled rejection:', reason);
        logger.error('system', 'Unhandled rejection', {
            reason: reason,
        });
    });
}

bootstrap().catch((err) => {
    console.error('[FATAL] Failed to start server:', err);
    process.exit(1);
});
