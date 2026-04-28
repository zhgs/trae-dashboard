"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createStatsRouter = createStatsRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function createStatsRouter(conversationStore, searchStore, logger) {
    const router = (0, express_1.Router)();
    router.get('/', async (req, res) => {
        try {
            const stats = await conversationStore.getStats();
            const topProjects = await searchStore.getTopProjects(10);
            const topTags = await searchStore.getTopTags(10);
            const weeklyTrend = await getWeeklyTrend(conversationStore);
            return (0, errorHandler_1.successResponse)(res, {
                ...stats,
                topProjects,
                topTags,
                weeklyTrend,
            });
        }
        catch (e) {
            logger?.error('api', 'Failed to get stats', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取统计数据失败', 500);
        }
    });
    router.get('/detail', async (req, res) => {
        try {
            const stats = await conversationStore.getStats();
            const workspaces = await conversationStore.getWorkspaces();
            const activeWorkspaces = workspaces.filter(w => w.is_enabled === 1);
            const workspacesWithConversations = workspaces.filter(w => w.last_scanned_at !== null);
            return (0, errorHandler_1.successResponse)(res, {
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
        }
        catch (e) {
            logger?.error('api', 'Failed to get detailed stats', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取详细统计失败', 500);
        }
    });
    return router;
}
async function getWeeklyTrend(conversationStore) {
    const trend = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        trend.push({ date: dateStr, count: 0 });
    }
    return trend;
}
//# sourceMappingURL=stats.js.map