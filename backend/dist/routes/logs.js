"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLogsRouter = createLogsRouter;
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
function createLogsRouter(logger, appLogger) {
    const router = (0, express_1.Router)();
    router.get('/', async (req, res) => {
        try {
            const { level, module, startDate, endDate, page = '1', pageSize = '50', } = req.query;
            const result = await logger.query({
                level: level,
                module: module,
                startDate: startDate ? parseInt(startDate, 10) : undefined,
                endDate: endDate ? parseInt(endDate, 10) : undefined,
                page: parseInt(page, 10),
                pageSize: Math.min(parseInt(pageSize, 10), 200),
            });
            return (0, errorHandler_1.paginatedResponse)(res, result.logs, result.total, parseInt(page, 10), Math.min(parseInt(pageSize, 10), 200));
        }
        catch (e) {
            appLogger?.error('api', 'Failed to get logs', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取日志失败', 500);
        }
    });
    router.get('/stats', async (req, res) => {
        try {
            const stats = await logger.getStats();
            return (0, errorHandler_1.successResponse)(res, stats);
        }
        catch (e) {
            appLogger?.error('api', 'Failed to get log stats', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '获取日志统计失败', 500);
        }
    });
    router.delete('/', async (req, res) => {
        try {
            const { olderThan } = req.query;
            const deleted = await logger.clear(olderThan ? parseInt(olderThan, 10) : undefined);
            return (0, errorHandler_1.successResponse)(res, {
                deleted,
                clearedAt: Date.now(),
            });
        }
        catch (e) {
            appLogger?.error('api', 'Failed to clear logs', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '清除日志失败', 500);
        }
    });
    router.post('/export', async (req, res) => {
        try {
            const { format = 'json', level, module, startDate, endDate } = req.body;
            const content = await logger.export(format === 'json' ? 'json' : 'txt');
            return (0, errorHandler_1.successResponse)(res, {
                content,
                format,
                exportedAt: Date.now(),
            });
        }
        catch (e) {
            appLogger?.error('api', 'Failed to export logs', { error: e.message });
            return (0, errorHandler_1.errorResponse)(res, 'INTERNAL_ERROR', '导出日志失败', 500);
        }
    });
    return router;
}
//# sourceMappingURL=logs.js.map