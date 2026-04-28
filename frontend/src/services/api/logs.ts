import { apiClient } from './index';
import { ApiResponse, LogEntry, LogLevel } from '@/types';

export interface LogQueryParams {
    level?: LogLevel;
    module?: string;
    startDate?: number;
    endDate?: number;
    page?: number;
    pageSize?: number;
}

export const logsApi = {
    async getLogs(params: LogQueryParams = {}): Promise<ApiResponse<{
        data: LogEntry[];
        total: number;
        page: number;
        pageSize: number;
        totalPages: number;
    }>> {
        const queryParams = new URLSearchParams();

        if (params.level) queryParams.set('level', params.level);
        if (params.module) queryParams.set('module', params.module);
        if (params.startDate) queryParams.set('startDate', params.startDate.toString());
        if (params.endDate) queryParams.set('endDate', params.endDate.toString());
        if (params.page) queryParams.set('page', params.page.toString());
        if (params.pageSize) queryParams.set('pageSize', params.pageSize.toString());

        const response = await apiClient.get(`/logs?${queryParams.toString()}`);
        return response.data;
    },

    async getStats(): Promise<ApiResponse<{
        total: number;
        byLevel: Record<LogLevel, number>;
        byModule: Record<string, number>;
        today: number;
        thisWeek: number;
    }>> {
        const response = await apiClient.get('/logs/stats');
        return response.data;
    },

    async clear(olderThan?: number): Promise<ApiResponse<{
        deleted: number;
        clearedAt: number;
    }>> {
        const queryParams = new URLSearchParams();
        if (olderThan) queryParams.set('olderThan', olderThan.toString());

        const response = await apiClient.delete(`/logs?${queryParams.toString()}`);
        return response.data;
    },

    async export(format: 'json' | 'txt' = 'json'): Promise<ApiResponse<{
        content: string;
        format: string;
        exportedAt: number;
    }>> {
        const response = await apiClient.post('/logs/export', { format });
        return response.data;
    },
};
