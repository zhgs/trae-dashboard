import { apiClient } from './index';
import { ApiResponse, SearchResultItem, DashboardStats } from '@/types';

export interface SearchParams {
    q: string;
    workspaceId?: string;
    isFavorite?: boolean;
    startDate?: number;
    endDate?: number;
    page?: number;
    pageSize?: number;
}

export const searchApi = {
    async search(params: SearchParams): Promise<ApiResponse<{
        query: string;
        items: SearchResultItem[];
        total: number;
        page: number;
        pageSize: number;
        totalPages: number;
        searchTime: number;
    }>> {
        const queryParams = new URLSearchParams();

        queryParams.set('q', params.q);
        if (params.workspaceId) queryParams.set('workspaceId', params.workspaceId);
        if (params.isFavorite !== undefined) queryParams.set('isFavorite', params.isFavorite.toString());
        if (params.startDate) queryParams.set('startDate', params.startDate.toString());
        if (params.endDate) queryParams.set('endDate', params.endDate.toString());
        if (params.page) queryParams.set('page', params.page.toString());
        if (params.pageSize) queryParams.set('pageSize', params.pageSize.toString());

        const response = await apiClient.get(`/search?${queryParams.toString()}`);
        return response.data;
    },

    async getTags(): Promise<ApiResponse<{
        tags: { name: string; count: number }[];
    }>> {
        const response = await apiClient.get('/search/tags');
        return response.data;
    },

    async getProjects(): Promise<ApiResponse<{
        projects: { name: string; count: number; workspaceId?: string }[];
    }>> {
        const response = await apiClient.get('/search/projects');
        return response.data;
    },
};

export const statsApi = {
    async getStats(): Promise<ApiResponse<DashboardStats>> {
        const response = await apiClient.get('/stats');
        return response.data;
    },

    async getDetailedStats(): Promise<ApiResponse<{
        conversations: {
            total: number;
            today: number;
            thisWeek: number;
            thisMonth: number;
            favorites: number;
            withTags: number;
        };
        messages: {
            total: number;
            averagePerConversation: number;
            userMessages: number;
            assistantMessages: number;
        };
        workspaces: {
            total: number;
            active: number;
            withConversations: number;
        };
        database: {
            size: number;
            lastBackupAt: number | null;
            ftsSize: number;
        };
    }>> {
        const response = await apiClient.get('/stats/detail');
        return response.data;
    },
};
