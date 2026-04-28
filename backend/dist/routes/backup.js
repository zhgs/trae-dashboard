"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBackupRouter = createBackupRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function createBackupRouter(backupManager, logger) {
    const router = (0, express_1.Router)();
    router.get('/list', async (req, res) => {
        try {
            const backups = await backupManager.listBackups();
            return (0, errorHandler_1.successResponse)(res, { backups, total: backups.length });
        }
        catch (e) {
            logger?.error('api', 'Failed to list backups', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取备份列表失败', 500);
        }
    });
    router.post('/create', async (req, res) => {
        try {
            const { name, description } = req.body;
            const backup = await backupManager.createBackup(name, description);
            return (0, errorHandler_1.successResponse)(res, { backup });
        }
        catch (e) {
            logger?.error('api', 'Failed to create backup', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '创建备份失败', 500);
        }
    });
    router.post('/restore/:backupId', async (req, res) => {
        try {
            const { backupId } = req.params;
            const { confirm } = req.body;
            if (!confirm) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '请确认恢复操作');
            }
            const success = await backupManager.restoreBackup(backupId);
            return (0, errorHandler_1.successResponse)(res, {
                restored: success,
                backupId,
                restoredAt: Date.now(),
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to restore backup', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '恢复备份失败', 500);
        }
    });
    router.delete('/:backupId', async (req, res) => {
        try {
            const { backupId } = req.params;
            const deleted = await backupManager.deleteBackup(backupId);
            return (0, errorHandler_1.successResponse)(res, {
                deleted,
                backupId,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to delete backup', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '删除备份失败', 500);
        }
    });
    router.post('/reset', async (req, res) => {
        try {
            const { confirm, backupFirst } = req.body;
            if (!confirm) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '请确认重置操作');
            }
            let backupCreated = false;
            let backupId = null;
            if (backupFirst) {
                const backup = await backupManager.createBackup('auto-backup-before-reset');
                backupCreated = true;
                backupId = backup.id;
            }
            return (0, errorHandler_1.successResponse)(res, {
                reset: true,
                backupCreated,
                backupId,
                resetAt: Date.now(),
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to reset database', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '重置数据库失败', 500);
        }
    });
    return router;
}
//# sourceMappingURL=backup.js.map