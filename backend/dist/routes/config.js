"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConfigRouter = createConfigRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function createConfigRouter(configManager, logger) {
    const router = (0, express_1.Router)();
    router.get('/', async (req, res) => {
        try {
            const config = await configManager.load();
            return (0, errorHandler_1.successResponse)(res, config);
        }
        catch (e) {
            logger?.error('api', 'Failed to get config', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取配置失败', 500);
        }
    });
    router.put('/', async (req, res) => {
        try {
            const updates = req.body;
            await configManager.save(updates);
            const config = await configManager.load();
            return (0, errorHandler_1.successResponse)(res, config);
        }
        catch (e) {
            logger?.error('api', 'Failed to update config', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '更新配置失败', 500);
        }
    });
    router.post('/paths', async (req, res) => {
        try {
            const { path: customPath } = req.body;
            if (!customPath || typeof customPath !== 'string') {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '路径不能为空');
            }
            const pathId = await configManager.addCustomPath(customPath);
            const validation = await configManager.validatePath(customPath);
            return (0, errorHandler_1.successResponse)(res, {
                pathId,
                validation,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to add path', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', e.message || '添加路径失败');
        }
    });
    router.delete('/paths/:pathId', async (req, res) => {
        try {
            const { pathId } = req.params;
            const deleted = await configManager.removeCustomPath(pathId);
            return (0, errorHandler_1.successResponse)(res, {
                deleted,
                pathId,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to remove path', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', e.message || '删除路径失败');
        }
    });
    router.patch('/paths/:pathId/toggle', async (req, res) => {
        try {
            const { pathId } = req.params;
            const { enabled } = req.body;
            if (typeof enabled !== 'boolean') {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', 'enabled 必须是布尔值');
            }
            const success = await configManager.togglePath(pathId, enabled);
            return (0, errorHandler_1.successResponse)(res, {
                pathId,
                enabled,
                success,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to toggle path', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '切换路径状态失败', 500);
        }
    });
    router.post('/paths/validate', async (req, res) => {
        try {
            const { path: pathToValidate } = req.body;
            if (!pathToValidate || typeof pathToValidate !== 'string') {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '路径不能为空');
            }
            const result = await configManager.validatePath(pathToValidate);
            return (0, errorHandler_1.successResponse)(res, result);
        }
        catch (e) {
            logger?.error('api', 'Failed to validate path', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '验证路径失败', 500);
        }
    });
    router.get('/default-paths', (req, res) => {
        try {
            const defaultPaths = configManager.getDefaultPaths();
            const platformPaths = configManager.getCurrentPlatformPaths();
            return (0, errorHandler_1.successResponse)(res, {
                defaultPaths,
                currentPlatformPaths: platformPaths,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to get default paths', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取默认路径失败', 500);
        }
    });
    return router;
}
//# sourceMappingURL=config.js.map