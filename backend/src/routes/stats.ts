import { Router, Request, Response } from 'express';
import { ConversationStore, SearchStore } from '../store';
import { successResponse, errorResponse } from '../middleware/errorHandler';
import { Logger } from '../logger';

export function createStatsRouter(
    conversationStore: ConversationStore,
    searchStore: SearchStore,
    logger?: Logger
): Router {
    const router = Router();

    router.get('/', async (req: Request, res: Response) => {
        try {
            const stats = await conversationStore.getStats();
            const topProjects = await searchStore.getTopProjects(10);
            const topTags = await searchStore.getTopTags(10);

            const weeklyTrend = await getWeeklyTrend(conversationStore);

            return successResponse(res, {
                ...stats,
                topProjects,
                topTags,
                weeklyTrend,
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to get stats', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取统计数据失败', 500);
        }
    });

    router.get('/detail', async (req: Request, res: Response) => {
        try {
            const stats = await conversationStore.getStats();
            const workspaces = await conversationStore.getWorkspaces();

            const activeWorkspaces = workspaces.filter(w => w.is_enabled === 1);
            const workspacesWithConversations = workspaces.filter(w => w.last_scanned_at !== null);

            return successResponse(res, {
                conversations: {
                    total: stats.totalConversations,
                    today: 0,
                    thisWeek: 0,
                    thisMonth: 0,
                    favorites: stats.favoriteCount,
                    withTags: stats.tagCount,
                },
                messages: {
                    total: stats.totalMessages,
                    averagePerConversation: stats.totalConversations > 0
                        ? Math.round(stats.totalMessages / stats.totalConversations)
                        : 0,
                    userMessages: 0,
                    assistantMessages: 0,
                },
                workspaces: {
                    total: stats.totalWorkspaces,
                    active: activeWorkspaces.length,
                    withConversations: workspacesWithConversations.length,
                },
                database: {
                    size: 0,
                    lastBackupAt: null,
                    ftsSize: 0,
                },
            });
        } catch (e: any) {
            logger?.error('api', 'Failed to get detailed stats', { error: e.message });
            return errorResponse(res, 'INTERNAL_ERROR', '获取详细统计失败', 500);
        }
    });

    return router;
}

async function getWeeklyTrend(
    conversationStore: ConversationStore
): Promise<{ date: string; count: number }[]> {
    const trend: { date: string; count: number }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        trend.push({ date: dateStr, count: 0 });
    }

    return trend;
}
