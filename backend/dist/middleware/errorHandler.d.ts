import { Request, Response, ErrorRequestHandler } from 'express';
import { Logger } from '../logger';
export declare function errorHandler(logger?: Logger): ErrorRequestHandler;
export declare function notFoundHandler(req: Request, res: Response): void;
export declare function successResponse<T>(res: Response, data: T): Response;
export declare function errorResponse(res: Response, code: string, message: string, statusCode?: number, details?: any): Response;
export declare function paginatedResponse<T>(res: Response, data: T[], total: number, page: number, pageSize: number): Response;
//# sourceMappingURL=errorHandler.d.ts.map