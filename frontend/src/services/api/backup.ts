import { apiClient } from './index';
import { ApiResponse } from '@/types';

interface BackupInfo {
    id: string;
    name: string;
    file_path: string;
    size: number;
    description?: string;
    created_at: number;
}

export const backupApi = {
    async list(): Promise<ApiResponse<{
        backups: BackupInfo[];
        total: number;
    }>> {
        const response = await apiClient.get('/backup/list');
        return response.data;
    },

    async create(name?: string, description?: string): Promise<ApiResponse<{
        backup: BackupInfo;
    }>> {
        const response = await apiClient.post('/backup/create', { name, description });
        return response.data;
    },

    async restore(backupId: string, confirm: boolean = true): Promise<ApiResponse<{
        restored: boolean;
        backupId: string;
        restoredAt: number;
    }>> {
        const response = await apiClient.post(`/backup/restore/${backupId}`, { confirm });
        return response.data;
    },

    async delete(backupId: string): Promise<ApiResponse<{
        deleted: boolean;
        backupId: string;
    }>> {
        const response = await apiClient.delete(`/backup/${backupId}`);
        return response.data;
    },

    async reset(confirm: boolean = true, backupFirst: boolean = true): Promise<ApiResponse<{
        reset: boolean;
        backupCreated: boolean;
        backupId: string | null;
        resetAt: number;
    }>> {
        const response = await apiClient.post('/backup/reset', { confirm, backupFirst });
        return response.data;
    },
};
