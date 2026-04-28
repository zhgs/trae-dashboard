import { Router, Request, Response } from 'express';
import { SearchStore, ConversationStore } from '../store';
import { successResponse, errorResponse, paginatedResponse } from '../middleware/errorHandler';
import { Logger } from '../logger';

export function createSearchRouter(
    searchStore: SearchStore,
    conversationStore: ConversationStore,
    logger?: Logger
): Router {
    const router = Router();

    router.get('/', async (req: Request, res: Response) => {
        try {
            const {
                q: query,
                workspaceId,
                isFavorite,
                startDate,
                endDate,
                page = '1',
                pageSize = '20',
                highlight = 'true',
                snippetLength = '100',
            } = req.query;

            if (!query || typeof query !== 'string' || query.trim() === '') {
                return errorResponse(res, 'VALIDATION_ERROR', '搜索关键词不能为空');
            }

            const result = await searchStore.searchWithMatches(query.trim(), {
                workspaceId: workspaceId as string,
                isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
                startDate: startDate ? parseInt(startDate as string, 10) : undefined,
                endDate: endDate ? parseInt(endDate as string, 10) : undefined,
                page: parseInt(page as string, 10),
                pageSize: Math.min(parseInt(pageSize as string, 10), 100),
                highlight: highlight === 'true',
                snippetLength: parseInt(snippetLength as string, 10),
            });

            return successResponse(res, {
                query: query.trim(),
                items: result.items,
                total: result.total,
                page: parseInt(page as string, 10),
                pageSize: Math.min(parseInt(pageSize as string, 10), 100),
                totalPages: Math.ceil(result.total / Math.min(parseInt(pageSize as string, 10), 100)),
                searchTime: result.searchTime,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to search', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '搜索失败', 500);
        }
    });

    router.get('/tags', async (req: Request, res: Response) => {
        try {
            const tags = await searchStore.getAllTags();
            return successResponse(res, { tags });
        } catch (e: any) {
            logger?.error('api', 'Failed to get tags', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取标签列表失败', 500);
        }
    });

    router.get('/projects', async (req: Request, res: Response) => {
        try {
            const { limit = '20' } = req.query;
            const projects = await searchStore.getTopProjects(parseInt(limit as string, 10));
            return successResponse(res, { projects });
        } catch (e: any) {
            logger?.error('api', 'Failed to get projects', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取项目列表失败', 500);
        }
    });

    router.post('/rebuild-index', async (req: Request, res: Response) => {
        try {
            await searchStore.rebuildFTSIndex();
            return successResponse(res, { rebuilt: true, rebuiltAt: Date.now() });
        } catch (e: any) {
            logger?.error('api', 'Failed to rebuild index', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '重建索引失败', 500);
        }
    });

    return router;
}
