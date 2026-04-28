import { apiClient } from './index';
import { ApiResponse, ScanState } from '@/types';

export const scanApi = {
    async start(pathIds?: string[]): Promise<ApiResponse<{
        scanId: string;
        status: string;
        startedAt: number;
        targetPaths: { pathId: string; path: string }[];
    }>> {
        const response = await apiClient.post('/scan/start', {
            paths: pathIds,
        });
        return response.data;
    },

    async getStatus(scanId: string): Promise<ApiResponse<ScanState & { scanId: string }>> {
        const response = await apiClient.get(`/scan/status/${scanId}`);
        return response.data;
    },

    async getHistory(limit = 20, offset = 0): Promise<ApiResponse<{
        items: (ScanState & {
            scanId: string;
            startedAt?: number;
            completedAt?: number;
        })[];
        total: number;
        limit: number;
        offset: number;
    }>> {
        const response = await apiClient.get(`/scan/history?limit=${limit}&offset=${offset}`);
        return response.data;
    },
};
