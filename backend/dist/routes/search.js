"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSearchRouter = createSearchRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function createSearchRouter(searchStore, conversationStore, logger) {
    const router = (0, express_1.Router)();
    router.get('/', async (req, res) => {
        try {
            const { q: query, workspaceId, isFavorite, startDate, endDate, page = '1', pageSize = '20', highlight = 'true', snippetLength = '100', } = req.query;
            if (!query || typeof query !== 'string' || query.trim() === '') {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '搜索关键词不能为空');
            }
            const result = await searchStore.searchWithMatches(query.trim(), {
                workspaceId: workspaceId,
                isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
                startDate: startDate ? parseInt(startDate, 10) : undefined,
                endDate: endDate ? parseInt(endDate, 10) : undefined,
                page: parseInt(page, 10),
                pageSize: Math.min(parseInt(pageSize, 10), 100),
                highlight: highlight === 'true',
                snippetLength: parseInt(snippetLength, 10),
            });
            return (0, errorHandler_1.successResponse)(res, {
                query: query.trim(),
                items: result.items,
                total: result.total,
                page: parseInt(page, 10),
                pageSize: Math.min(parseInt(pageSize, 10), 100),
                totalPages: Math.ceil(result.total / Math.min(parseInt(pageSize, 10), 100)),
                searchTime: result.searchTime,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to search', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '搜索失败', 500);
        }
    });
    router.get('/tags', async (req, res) => {
        try {
            const tags = await searchStore.getAllTags();
            return (0, errorHandler_1.successResponse)(res, { tags });
        }
        catch (e) {
            logger?.error('api', 'Failed to get tags', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取标签列表失败', 500);
        }
    });
    router.get('/projects', async (req, res) => {
        try {
            const { limit = '20' } = req.query;
            const projects = await searchStore.getTopProjects(parseInt(limit, 10));
            return (0, errorHandler_1.successResponse)(res, { projects });
        }
        catch (e) {
            logger?.error('api', 'Failed to get projects', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取项目列表失败', 500);
        }
    });
    router.post('/rebuild-index', async (req, res) => {
        try {
            await searchStore.rebuildFTSIndex();
            return (0, errorHandler_1.successResponse)(res, { rebuilt: true, rebuiltAt: Date.now() });
        }
        catch (e) {
            logger?.error('api', 'Failed to rebuild index', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '重建索引失败', 500);
        }
    });
    return router;
}
//# sourceMappingURL=search.js.map