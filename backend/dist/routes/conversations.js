"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConversationsRouter = createConversationsRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function convertToConversationListItem(record) {
    let tags = [];
    try {
        tags = JSON.parse(record.tags || '[]');
        if (!Array.isArray(tags)) {
            tags = [];
        }
    }
    catch (e) {
        tags = [];
    }
    return {
        id: record.id,
        workspaceId: record.workspace_id,
        projectName: record.project_name,
        workspacePath: record.workspace_path,
        title: record.title,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
        messageCount: record.message_count,
        isFavorite: record.is_favorite === 1,
        tags,
        preview: record.preview,
    };
}
function createConversationsRouter(conversationStore, logger) {
    const router = (0, express_1.Router)();
    router.get('/', async (req, res) => {
        try {
            const { page = '1', pageSize = '20', workspaceId, projectName, isFavorite, tags, startDate, endDate, sortBy = 'created_at', sortOrder = 'desc', searchKeyword, } = req.query;
            const options = {
                page: parseInt(page, 10),
                pageSize: Math.min(parseInt(pageSize, 10), 100),
                workspaceId: workspaceId,
                projectName: projectName,
                isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
                tags: tags ? tags.split(',') : undefined,
                startDate: startDate ? parseInt(startDate, 10) : undefined,
                endDate: endDate ? parseInt(endDate, 10) : undefined,
                sortBy: sortBy,
                sortOrder: sortOrder,
                searchKeyword: searchKeyword,
            };
            const result = await conversationStore.getConversations(options);
            const convertedData = result.data.map(convertToConversationListItem);
            return (0, errorHandler_1.paginatedResponse)(res, convertedData, result.total, result.page, result.pageSize);
        }
        catch (e) {
            logger?.error('api', 'Failed to get conversations', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取会话列表失败', 500);
        }
    });
    router.get('/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const result = await conversationStore.getConversation(id);
            if (!result) {
                return (0, errorHandler_1.errorResponse)(res, 'NOT_FOUND', '会话不存在', 404);
            }
            return (0, errorHandler_1.successResponse)(res, {
                conversation: result.conversation,
                messages: result.messages,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to get conversation', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取会话详情失败', 500);
        }
    });
    router.patch('/:id/favorite', async (req, res) => {
        try {
            const { id } = req.params;
            const { isFavorite } = req.body;
            if (typeof isFavorite !== 'boolean') {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', 'isFavorite 必须是布尔值');
            }
            const success = await conversationStore.setFavorite(id, isFavorite);
            if (!success) {
                return (0, errorHandler_1.errorResponse)(res, 'NOT_FOUND', '会话不存在', 404);
            }
            return (0, errorHandler_1.successResponse)(res, {
                id,
                isFavorite,
                updatedAt: Date.now(),
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to set favorite', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '设置收藏状态失败', 500);
        }
    });
    router.patch('/:id/tags', async (req, res) => {
        try {
            const { id } = req.params;
            const { tags } = req.body;
            if (!Array.isArray(tags)) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', 'tags 必须是数组');
            }
            if (tags.length > 10) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '标签数量不能超过 10 个');
            }
            const success = await conversationStore.setTags(id, tags);
            if (!success) {
                return (0, errorHandler_1.errorResponse)(res, 'NOT_FOUND', '会话不存在', 404);
            }
            return (0, errorHandler_1.successResponse)(res, {
                id,
                tags,
                updatedAt: Date.now(),
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to set tags', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '设置标签失败', 500);
        }
    });
    router.post('/batch', async (req, res) => {
        try {
            const { action, conversationIds, params } = req.body;
            if (!conversationIds || !Array.isArray(conversationIds)) {
                return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', 'conversationIds 必须是数组');
            }
            const results = [];
            let successCount = 0;
            for (const id of conversationIds) {
                try {
                    let success = false;
                    if (action === 'set_favorite') {
                        success = await conversationStore.setFavorite(id, params.isFavorite);
                    }
                    else if (action === 'add_tags') {
                        const conv = await conversationStore.getConversation(id);
                        if (conv) {
                            const existingTags = JSON.parse(conv.conversation.tags || '[]');
                            const newTags = [...new Set([...existingTags, ...params.tags])];
                            success = await conversationStore.setTags(id, newTags);
                        }
                    }
                    else if (action === 'remove_tags') {
                        const conv = await conversationStore.getConversation(id);
                        if (conv) {
                            const existingTags = JSON.parse(conv.conversation.tags || '[]');
                            const newTags = existingTags.filter((t) => !params.tags.includes(t));
                            success = await conversationStore.setTags(id, newTags);
                        }
                    }
                    else {
                        return (0, errorHandler_1.errorResponse)(res, 'VALIDATION_ERROR', '不支持的操作类型');
                    }
                    results.push({ id, success });
                    if (success)
                        successCount++;
                }
                catch (e) {
                    results.push({ id, success: false, error: e.message });
                }
            }
            return (0, errorHandler_1.successResponse)(res, {
                successCount,
                failedCount: conversationIds.length - successCount,
                results,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to process batch operation', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '批量操作失败', 500);
        }
    });
    return router;
}
//# sourceMappingURL=conversations.js.map