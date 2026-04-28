import { Router, Request, Response } from 'express';
import { BackupManager } from '../store';
import { successResponse, errorResponse } from '../middleware/errorHandler';
import { Logger } from '../logger';

export function createBackupRouter(
    backupManager: BackupManager,
    logger?: Logger
): Router {
    const router = Router();

    router.get('/list', async (req: Request, res: Response) => {
        try {
            const backups = await backupManager.listBackups();
            return successResponse(res, { backups, total: backups.length });
        } catch (e: any) {
            logger?.error('api', 'Failed to list backups', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取备份列表失败', 500);
        }
    });

    router.post('/create', async (req: Request, res: Response) => {
        try {
            const { name, description } = req.body;
            const backup = await backupManager.createBackup(name, description);
            return successResponse(res, { backup });
        } catch (e: any) {
            logger?.error('api', 'Failed to create backup', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '创建备份失败', 500);
        }
    });

    router.post('/restore/:backupId', async (req: Request, res: Response) => {
        try {
            const { backupId } = req.params;
            const { confirm } = req.body;

            if (!confirm) {
                return errorResponse(res, 'VALIDATION_ERROR', '请确认恢复操作');
            }

            const success = await backupManager.restoreBackup(backupId);

            return successResponse(res, {
                restored: success,
                backupId,
                restoredAt: Date.now(),
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to restore backup', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '恢复备份失败', 500);
        }
    });

    router.delete('/:backupId', async (req: Request, res: Response) => {
        try {
            const { backupId } = req.params;
            const deleted = await backupManager.deleteBackup(backupId);

            return successResponse(res, {
                deleted,
                backupId,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to delete backup', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '删除备份失败', 500);
        }
    });

    router.post('/reset', async (req: Request, res: Response) => {
        try {
            const { confirm, backupFirst } = req.body;

            if (!confirm) {
                return errorResponse(res, 'VALIDATION_ERROR', '请确认重置操作');
            }

            let backupCreated = false;
            let backupId: string | null = null;

            if (backupFirst) {
                const backup = await backupManager.createBackup('auto-backup-before-reset');
                backupCreated = true;
                backupId = backup.id;
            }

            return successResponse(res, {
                reset: true,
                backupCreated,
                backupId,
                resetAt: Date.now(),
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to reset database', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '重置数据库失败', 500);
        }
    });

    return router;
}
