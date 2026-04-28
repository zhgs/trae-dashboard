"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const path = __importStar(require("path"));
const app_1 = require("./app");
const config_1 = require("./config");
const scanner_1 = require("./scanner");
const store_1 = require("./store");
const logger_1 = require("./logger");
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8081;
const DATA_DIR = path.join(__dirname, '../data');
async function bootstrap() {
    console.log('[INFO] Trae Dashboard Backend - Starting...');
    console.log('[INFO] Data directory:', DATA_DIR);
    const configManager = new config_1.ConfigManager(DATA_DIR);
    const databaseManager = new store_1.DatabaseManager(DATA_DIR);
    await databaseManager.init();
    const db = databaseManager.getDb();
    const logger = new logger_1.Logger(db);
    logger.setLevel('debug');
    const conversationStore = new store_1.ConversationStore(db);
    const messageStore = new store_1.MessageStore(db);
    const searchStore = new store_1.SearchStore(db);
    const backupManager = new store_1.BackupManager(db, path.join(DATA_DIR, 'app.db'), DATA_DIR);
    const scanner = new scanner_1.DirectoryScanner();
    databaseManager.setLogger(logger);
    conversationStore.setLogger(logger);
    messageStore.setLogger(logger);
    searchStore.setLogger(logger);
    backupManager.setLogger(logger);
    scanner.setLogger(logger);
    const deps = {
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
    const app = await (0, app_1.createApp)(deps);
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
//# sourceMappingURL=index.js.map