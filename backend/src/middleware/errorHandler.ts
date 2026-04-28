import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { Logger } from '../logger';

export function errorHandler(logger?: Logger): ErrorRequestHandler {
    return (err: Error, req: Request, res: Response, next: NextFunction) => {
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

export function notFoundHandler(req: Request, res: Response): void {
    res.status(404).json({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: '资源不存在',
            details: { path: req.path },
        },
    });
}

export function successResponse<T>(res: Response, data: T): Response {
    return res.json({
        success: true,
        data,
    });
}

export function errorResponse(
    res: Response,
    code: string,
    message: string,
    statusCode: number = 400,
    details?: any
): Response {
    return res.status(statusCode).json({
        success: false,
        error: {
            code,
            message,
            details,
        },
    });
}

export function paginatedResponse<T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    pageSize: number
): Response {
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
