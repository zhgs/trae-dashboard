import { Router, Request, Response } from 'express';
import { ConversationStore, ConversationQueryOptions } from '../store';
import { successResponse, errorResponse, paginatedResponse } from '../middleware/errorHandler';
import { Logger } from '../logger';
import { ConversationRecord, ConversationListItem } from '../types';

function convertToConversationListItem(record: ConversationRecord & { preview?: string }): ConversationListItem {
    let tags: string[] = [];
    try {
        tags = JSON.parse(record.tags || '[]');
        if (!Array.isArray(tags)) {
            tags = [];
        }
    } catch (e) {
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

export function createConversationsRouter(
    conversationStore: ConversationStore,
    logger?: Logger
): Router {
    const router = Router();

    router.get('/', async (req: Request, res: Response) => {
        try {
            const {
                page = '1',
                pageSize = '20',
                workspaceId,
                projectName,
                isFavorite,
                tags,
                startDate,
                endDate,
                sortBy = 'created_at',
                sortOrder = 'desc',
                searchKeyword,
            } = req.query;

            const options: ConversationQueryOptions = {
                page: parseInt(page as string, 10),
                pageSize: Math.min(parseInt(pageSize as string, 10), 100),
                workspaceId: workspaceId as string,
                projectName: projectName as string,
                isFavorite: isFavorite !== undefined ? isFavorite === 'true' : undefined,
                tags: tags ? (tags as string).split(',') : undefined,
                startDate: startDate ? parseInt(startDate as string, 10) : undefined,
                endDate: endDate ? parseInt(endDate as string, 10) : undefined,
                sortBy: sortBy as 'created_at' | 'updated_at' | 'message_count',
                sortOrder: sortOrder as 'asc' | 'desc',
                searchKeyword: searchKeyword as string,
            };

            const result = await conversationStore.getConversations(options);

            const convertedData = result.data.map(convertToConversationListItem);

            return paginatedResponse(
                res,
                convertedData,
                result.total,
                result.page,
                result.pageSize
            );
        } catch (e: any) {
            logger?.error('api', 'Failed to get conversations', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取会话列表失败', 500);
        }
    });

    router.get('/:id', async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const result = await conversationStore.getConversation(id);

            if (!result) {
                return errorResponse(res, 'NOT_FOUND', '会话不存在', 404);
            }

            return successResponse(res, {
                conversation: result.conversation,
                messages: result.messages,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to get conversation', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取会话详情失败', 500);
        }
    });

    router.patch('/:id/favorite', async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { isFavorite } = req.body;

            if (typeof isFavorite !== 'boolean') {
                return errorResponse(res, 'VALIDATION_ERROR', 'isFavorite 必须是布尔值');
            }

            const success = await conversationStore.setFavorite(id, isFavorite);

            if (!success) {
                return errorResponse(res, 'NOT_FOUND', '会话不存在', 404);
            }

            return successResponse(res, {
                id,
                isFavorite,
                updatedAt: Date.now(),
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to set favorite', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '设置收藏状态失败', 500);
        }
    });

    router.patch('/:id/tags', async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tags } = req.body;

            if (!Array.isArray(tags)) {
                return errorResponse(res, 'VALIDATION_ERROR', 'tags 必须是数组');
            }

            if (tags.length > 10) {
                return errorResponse(res, 'VALIDATION_ERROR', '标签数量不能超过 10 个');
            }

            const success = await conversationStore.setTags(id, tags);

            if (!success) {
                return errorResponse(res, 'NOT_FOUND', '会话不存在', 404);
            }

            return successResponse(res, {
                id,
                tags,
                updatedAt: Date.now(),
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to set tags', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '设置标签失败', 500);
        }
    });

    router.post('/batch', async (req: Request, res: Response) => {
        try {
            const { action, conversationIds, params } = req.body;

            if (!conversationIds || !Array.isArray(conversationIds)) {
                return errorResponse(res, 'VALIDATION_ERROR', 'conversationIds 必须是数组');
            }

            const results: { id: string; success: boolean; error?: string }[] = [];
            let successCount = 0;

            for (const id of conversationIds) {
                try {
                    let success = false;

                    if (action === 'set_favorite') {
                        success = await conversationStore.setFavorite(id, params.isFavorite);
                    } else if (action === 'add_tags') {
                        const conv = await conversationStore.getConversation(id);
                        if (conv) {
                            const existingTags = JSON.parse(conv.conversation.tags || '[]');
                            const newTags = [...new Set([...existingTags, ...params.tags])];
                            success = await conversationStore.setTags(id, newTags);
                        }
                    } else if (action === 'remove_tags') {
                        const conv = await conversationStore.getConversation(id);
                        if (conv) {
                            const existingTags = JSON.parse(conv.conversation.tags || '[]');
                            const newTags = existingTags.filter((t: string) => !params.tags.includes(t));
                            success = await conversationStore.setTags(id, newTags);
                        }
                    } else {
                        return errorResponse(res, 'VALIDATION_ERROR', '不支持的操作类型');
                    }

                    results.push({ id, success });
                    if (success) successCount++;
                } catch (e: any) {
                    results.push({ id, success: false, error: e.message });
                }
            }

            return successResponse(res, {
                successCount,
                failedCount: conversationIds.length - successCount,
                results,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to process batch operation', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '批量操作失败', 500);
        }
    });

    return router;
}
