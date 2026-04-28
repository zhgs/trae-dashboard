"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createScanRouter = createScanRouter;
const express_1 = require("express");
const parser_1 = require("../parser");
const errorHandler_1 = require("../middleware/errorHandler");
const scanStates = new Map();
function createScanRouter(configManager, scanner, conversationStore, messageStore, logger) {
    const router = (0, express_1.Router)();
    router.post('/start', async (req, res) => {
        try {
            const { paths: pathIds } = req.body;
            const config = await configManager.load();
            let enabledPaths = config.paths.filter(p => p.enabled);
            if (pathIds && pathIds.length > 0) {
                enabledPaths = enabledPaths.filter(p => pathIds.includes(p.id));
            }
            if (enabledPaths.length === 0) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '没有启用的扫描路径');
            }
            const scanId = `scan-${Date.now()}`;
            scanStates.set(scanId, {
                status: 'running',
                progress: { current: 0, total: 0 },
                startedAt: Date.now(),
            });
            const responseData = {
                scanId,
                status: 'running',
                startedAt: Date.now(),
                targetPaths: enabledPaths.map(p => ({
                    pathId: p.id,
                    path: p.path,
                })),
            };
            runScanInBackground(scanId, enabledPaths.map(p => p.path), scanner, conversationStore, messageStore, logger);
            return (0, errorHandler_1.successResponse)(res, responseData);
        }
        catch (e) {
            logger?.error('api', 'Failed to start scan', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '启动扫描失败', 500);
        }
    });
    router.get('/status/:scanId', async (req, res) => {
        try {
            const { scanId } = req.params;
            const state = scanStates.get(scanId);
            if (!state) {
                return (0, errorHandler_1.errorResponse)(res, 'NOT_FOUND', '扫描任务不存在', 404);
            }
            return (0, errorHandler_1.successResponse)(res, {
                scanId,
                ...state,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to get scan status', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取扫描状态失败', 500);
        }
    });
    router.get('/history', async (req, res) => {
        try {
            const { limit = '20', offset = '0' } = req.query;
            const limitNum = parseInt(limit, 10);
            const offsetNum = parseInt(offset, 10);
            const history = Array.from(scanStates.entries())
                .slice(offsetNum, offsetNum + limitNum)
                .map(([scanId, state]) => ({
                scanId,
                status: state.status,
                stats: state.results,
                startedAt: state.startedAt,
                completedAt: state.completedAt,
            }));
            return (0, errorHandler_1.successResponse)(res, {
                items: history,
                total: scanStates.size,
                limit: limitNum,
                offset: offsetNum,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to get scan history', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取扫描历史失败', 500);
        }
    });
    return router;
}
async function runScanInBackground(scanId, paths, scanner, conversationStore, messageStore, logger) {
    const state = scanStates.get(scanId);
    if (!state)
        return;
    let totalWorkspaces = 0;
    let completedWorkspaces = 0;
    let totalConversations = 0;
    let newConversations = 0;
    let updatedConversations = 0;
    let skippedFiles = 0;
    let errors = 0;
    try {
        const allWorkspaces = [];
        for (const rootPath of paths) {
            const result = await scanner.scanPath(rootPath);
            allWorkspaces.push(...result.workspaces);
            skippedFiles += result.skipped.length;
        }
        totalWorkspaces = allWorkspaces.length;
        state.progress = { current: 0, total: totalWorkspaces };
        scanStates.set(scanId, { ...state });
        for (const workspace of allWorkspaces) {
            try {
                logger?.info('scan', 'Processing workspace', {
                    workspaceId: workspace.workspaceId,
                    path: workspace.path,
                    projectName: workspace.projectName,
                });
                await conversationStore.saveWorkspace({
                    id: workspace.workspaceId,
                    path: workspace.path,
                    projectName: workspace.projectName,
                    dbPath: workspace.dbPath,
                    lastModified: workspace.lastModified,
                });
                const parser = new parser_1.StateDbParser(workspace.dbPath);
                if (logger)
                    parser.setLogger(logger);
                await parser.openReadonly();
                const parseResult = await parser.parseAll(workspace, {
                    onProgress: (progress) => {
                        logger?.debug('scan', 'Parsing progress', {
                            workspaceId: workspace.workspaceId,
                            current: progress.current,
                            total: progress.total,
                        });
                    },
                });
                for (const conv of parseResult.conversations) {
                    const isDuplicate = await conversationStore.isDuplicate(conv.contentHash);
                    if (!isDuplicate) {
                        newConversations++;
                    }
                    else {
                        updatedConversations++;
                    }
                    await conversationStore.saveConversation(conv);
                    await messageStore.deleteMessages(conv.conversationId);
                    for (const msg of conv.messages) {
                        await messageStore.saveMessage(conv.conversationId, msg);
                    }
                    totalConversations++;
                }
                errors += parseResult.errors.length;
                parser.close();
                await conversationStore.updateWorkspaceScanTime(workspace.workspaceId);
                completedWorkspaces++;
                state.progress = { current: completedWorkspaces, total: totalWorkspaces };
                scanStates.set(scanId, { ...state });
            }
            catch (e) {
                logger?.error('scan', 'Failed to process workspace', {
                    workspaceId: workspace.workspaceId,
                    error: e.message,
                });
                errors++;
            }
        }
        state.status = 'completed';
        state.results = {
            totalWorkspaces,
            completedWorkspaces,
            totalConversations,
            newConversations,
            updatedConversations,
            skippedFiles,
            errors,
        };
        state.completedAt = Date.now();
        scanStates.set(scanId, { ...state });
        logger?.info('scan', 'Scan completed', {
            scanId,
            totalWorkspaces,
            completedWorkspaces,
            totalConversations,
            newConversations,
            duration: (state.completedAt - (state.startedAt || Date.now())) / 1000,
        });
    }
    catch (e) {
        logger?.error('scan', 'Scan failed', { scanId, error: e.message });
        state.status = 'error';
        state.error = e.message;
        state.results = {
            totalWorkspaces,
            completedWorkspaces,
            totalConversations,
            newConversations,
            updatedConversations,
            skippedFiles,
            errors: errors + 1,
        };
        state.completedAt = Date.now();
        scanStates.set(scanId, { ...state });
    }
}
//# sourceMappingURL=scan.js.map