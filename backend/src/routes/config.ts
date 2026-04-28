import { Router, Request, Response } from 'express';
import { ConfigManager } from '../config';
import { successResponse, errorResponse } from '../middleware/errorHandler';
import { Logger } from '../logger';

export function createConfigRouter(
    configManager: ConfigManager,
    logger?: Logger
): Router {
    const router = Router();

    router.get('/', async (req: Request, res: Response) => {
        try {
            const config = await configManager.load();
            return successResponse(res, config);
        } catch (e: any) {
            logger?.error('api', 'Failed to get config', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取配置失败', 500);
        }
    });

    router.put('/', async (req: Request, res: Response) => {
        try {
            const updates = req.body;
            await configManager.save(updates);
            const config = await configManager.load();
            return successResponse(res, config);
        } catch (e: any) {
            logger?.error('api', 'Failed to update config', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '更新配置失败', 500);
        }
    });

    router.post('/paths', async (req: Request, res: Response) => {
        try {
            const { path: customPath } = req.body;

            if (!customPath || typeof customPath !== 'string') {
                return errorResponse(res, 'VALIDATION_ERROR', '路径不能为空');
            }

            const pathId = await configManager.addCustomPath(customPath);
            const validation = await configManager.validatePath(customPath);

            return successResponse(res, {
                pathId,
                validation,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to add path', { error: e.message });
            return errorResponse(res, 'VALIDATION_ERROR', e.message || '添加路径失败');
        }
    });

    router.delete('/paths/:pathId', async (req: Request, res: Response) => {
        try {
            const { pathId } = req.params;
            const deleted = await configManager.removeCustomPath(pathId);

            return successResponse(res, {
                deleted,
                pathId,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to remove path', { error: e.message });
            return errorResponse(res, 'VALIDATION_ERROR', e.message || '删除路径失败');
        }
    });

    router.patch('/paths/:pathId/toggle', async (req: Request, res: Response) => {
        try {
            const { pathId } = req.params;
            const { enabled } = req.body;

            if (typeof enabled !== 'boolean') {
                return errorResponse(res, 'VALIDATION_ERROR', 'enabled 必须是布尔值');
            }

            const success = await configManager.togglePath(pathId, enabled);

            return successResponse(res, {
                pathId,
                enabled,
                success,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to toggle path', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '切换路径状态失败', 500);
        }
    });

    router.post('/paths/validate', async (req: Request, res: Response) => {
        try {
            const { path: pathToValidate } = req.body;

            if (!pathToValidate || typeof pathToValidate !== 'string') {
                return errorResponse(res, 'VALIDATION_ERROR', '路径不能为空');
            }

            const result = await configManager.validatePath(pathToValidate);
            return successResponse(res, result);
        } catch (e: any) {
            logger?.error('api', 'Failed to validate path', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '验证路径失败', 500);
        }
    });

    router.get('/default-paths', (req: Request, res: Response) => {
        try {
            const defaultPaths = configManager.getDefaultPaths();
            const platformPaths = configManager.getCurrentPlatformPaths();

            return successResponse(res, {
                defaultPaths,
                currentPlatformPaths: platformPaths,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to get default paths', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取默认路径失败', 500);
        }
    });

    return router;
}
