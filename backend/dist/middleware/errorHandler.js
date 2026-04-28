"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
exports.notFoundHandler = notFoundHandler;
exports.successResponse = successResponse;
exports.errorResponse = errorResponse;
exports.paginatedResponse = paginatedResponse;
function errorHandler(logger) {
    return (err, req, res, next) => {
        logger?.error('api', err.message, {
            stack: err.stack,
            method: req.method,
            path: req.path,
        });
        res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: process.env.NODE_ENV === 'development'
                    ? err.message
                    : '服务器内部错误',
            },
        });
    };
}
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: '资源不存在',
            details: { path: req.path },
        },
    });
}
function successResponse(res, data) {
    return res.json({
        success: true,
        data,
    });
}
function errorResponse(res, code, message, statusCode = 400, details) {
    return res.status(statusCode).json({
        success: false,
        error: {
            code,
            message,
            details,
        },
    });
}
function paginatedResponse(res, data, total, page, pageSize) {
    return res.json({
        success: true,
        data: {
            data,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        },
    });
}
//# sourceMappingURL=errorHandler.js.map