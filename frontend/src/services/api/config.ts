import { apiClient } from './index';
import { ApiResponse, AppConfig, PathValidationResult } from '@/types';

export const configApi = {
    async getConfig(): Promise<ApiResponse<AppConfig>> {
        const response = await apiClient.get('/config');
        return response.data;
    },

    async updateConfig(updates: Partial<AppConfig>): Promise<ApiResponse<AppConfig>> {
        const response = await apiClient.put('/config', updates);
        return response.data;
    },

    async addPath(path: string): Promise<ApiResponse<{
        pathId: string;
        validation: PathValidationResult;
    }>> {
        const response = await apiClient.post('/config/paths', { path });
        return response.data;
    },

    async removePath(pathId: string): Promise<ApiResponse<{
        deleted: boolean;
        pathId: string;
    }>> {
        const response = await apiClient.delete(`/config/paths/${pathId}`);
        return response.data;
    },

    async togglePath(pathId: string, enabled: boolean): Promise<ApiResponse<{
        pathId: string;
        enabled: boolean;
        success: boolean;
    }>> {
        const response = await apiClient.patch(`/config/paths/${pathId}/toggle`, {
            enabled,
        });
        return response.data;
    },

    async validatePath(path: string): Promise<ApiResponse<PathValidationResult>> {
        const response = await apiClient.post('/config/paths/validate', { path });
        return response.data;
    },

    async getDefaultPaths(): Promise<ApiResponse<{
        defaultPaths: { windows: string; mac: string; linux: string };
        currentPlatformPaths: string[];
    }>> {
        const response = await apiClient.get('/config/default-paths');
        return response.data;
    },
};
