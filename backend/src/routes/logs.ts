import { Router, Request, Response } from 'express';
import { Logger } from '../logger';
import { successResponse, errorResponse, paginatedResponse } from '../middleware/errorHandler';

export function createLogsRouter(
    logger: Logger,
    appLogger?: Logger
): Router {
    const router = Router();

    router.get('/', async (req: Request, res: Response) => {
        try {
            const {
                level,
                module,
                startDate,
                endDate,
                page = '1',
                pageSize = '50',
            } = req.query;

            const result = await logger.query({
                level: level as 'debug' | 'info' | 'warn' | 'error' | undefined,
                module: module as string,
                startDate: startDate ? parseInt(startDate as string, 10) : undefined,
                endDate: endDate ? parseInt(endDate as string, 10) : undefined,
                page: parseInt(page as string, 10),
                pageSize: Math.min(parseInt(pageSize as string, 10), 200),
            });

            return paginatedResponse(
                res,
                result.logs,
                result.total,
                parseInt(page as string, 10),
                Math.min(parseInt(pageSize as string, 10), 200)
            );
        } catch (e: any) {
            appLogger?.error('api', 'Failed to get logs', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取日志失败', 500);
        }
    });

    router.get('/stats', async (req: Request, res: Response) => {
        try {
            const stats = await logger.getStats();
            return successResponse(res, stats);
        } catch (e: any) {
            appLogger?.error('api', 'Failed to get log stats', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取日志统计失败', 500);
        }
    });

    router.delete('/', async (req: Request, res: Response) => {
        try {
            const { olderThan } = req.query;
            const deleted = await logger.clear(
                olderThan ? parseInt(olderThan as string, 10) : undefined
            );

            return successResponse(res, {
                deleted,
                clearedAt: Date.now(),
            });
        } catch (e: any) {
            appLogger?.error('api', 'Failed to clear logs', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '清除日志失败', 500);
        }
    });

    router.post('/export', async (req: Request, res: Response) => {
        try {
            const { format = 'json', level, module, startDate, endDate } = req.body;

            const content = await logger.export(format === 'json' ? 'json' : 'txt');

            return successResponse(res, {
                content,
                format,
                exportedAt: Date.now(),
            });
        } catch (e: any) {
            appLogger?.error('api', 'Failed to export logs', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '导出日志失败', 500);
        }
    });

    return router;
}
