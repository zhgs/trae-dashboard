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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const cors_1 = require("./middleware/cors");
const errorHandler_1 = require("./middleware/errorHandler");
const routes_1 = require("./routes");
async function createApp(deps) {
    const app = (0, express_1.default)();
    (0, cors_1.setupCors)(app);
    app.use(express_1.default.json({ limit: '50mb' }));
    app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
    app.use((req, res, next) => {
        deps.logger.debug('api', 'Request received', {
            method: req.method,
            path: req.path,
            ip: req.ip,
        });
        next();
    });
    const apiRouter = express_1.default.Router();
    apiRouter.use('/config', (0, routes_1.createConfigRouter)(deps.configManager, deps.logger));
    apiRouter.use('/scan', (0, routes_1.createScanRouter)(deps.configManager, deps.scanner, deps.conversationStore, deps.messageStore, deps.logger));
    apiRouter.use('/conversations', (0, routes_1.createConversationsRouter)(deps.conversationStore, deps.logger));
    apiRouter.use('/search', (0, routes_1.createSearchRouter)(deps.searchStore, deps.conversationStore, deps.logger));
    apiRouter.use('/stats', (0, routes_1.createStatsRouter)(deps.conversationStore, deps.searchStore, deps.logger));
    apiRouter.use('/backup', (0, routes_1.createBackupRouter)(deps.backupManager, deps.logger));
    apiRouter.use('/logs', (0, routes_1.createLogsRouter)(deps.logger, deps.logger));
    apiRouter.get('/health', (req, res) => {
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
        app.use(express_1.default.static(frontendDir));
        app.get('*', (req, res) => {
            res.sendFile(path.join(frontendDir, 'index.html'));
        });
    }
    app.use(errorHandler_1.notFoundHandler);
    app.use((0, errorHandler_1.errorHandler)(deps.logger));
    return app;
}
//# sourceMappingURL=app.js.map