import { apiClient } from './index';
import {
    ApiResponse,
    PaginatedResponse,
    ConversationListItem,
    ConversationDetail,
    Message
} from '@/types';

export interface ConversationListParams {
    page?: number;
    pageSize?: number;
    workspaceId?: string;
    projectName?: string;
    isFavorite?: boolean;
    tags?: string[];
    startDate?: number;
    endDate?: number;
    sortBy?: 'created_at' | 'updated_at' | 'message_count';
    sortOrder?: 'asc' | 'desc';
    searchKeyword?: string;
}

export const conversationsApi = {
    async getList(params: ConversationListParams = {}): Promise<ApiResponse<PaginatedResponse<ConversationListItem>>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.set('page', params.page.toString());
        if (params.pageSize) queryParams.set('pageSize', params.pageSize.toString());
        if (params.workspaceId) queryParams.set('workspaceId', params.workspaceId);
        if (params.projectName) queryParams.set('projectName', params.projectName);
        if (params.isFavorite !== undefined) queryParams.set('isFavorite', params.isFavorite.toString());
        if (params.tags && params.tags.length > 0) queryParams.set('tags', params.tags.join(','));
        if (params.startDate) queryParams.set('startDate', params.startDate.toString());
        if (params.endDate) queryParams.set('endDate', params.endDate.toString());
        if (params.sortBy) queryParams.set('sortBy', params.sortBy);
        if (params.sortOrder) queryParams.set('sortOrder', params.sortOrder);
        if (params.searchKeyword) queryParams.set('searchKeyword', params.searchKeyword);

        const response = await apiClient.get(`/conversations?${queryParams.toString()}`);
        return response.data;
    },

    async getDetail(id: string): Promise<ApiResponse<{
        conversation: ConversationDetail['conversation'];
        messages: Message[];
    }>> {
        const response = await apiClient.get(`/conversations/${id}`);
        return response.data;
    },

    async setFavorite(id: string, isFavorite: boolean): Promise<ApiResponse<{
        id: string;
        isFavorite: boolean;
        updatedAt: number;
    }>> {
        const response = await apiClient.patch(`/conversations/${id}/favorite`, {
            isFavorite,
        });
        return response.data;
    },

    async setTags(id: string, tags: string[]): Promise<ApiResponse<{
        id: string;
        tags: string[];
        updatedAt: number;
    }>> {
        const response = await apiClient.patch(`/conversations/${id}/tags`, {
            tags,
        });
        return response.data;
    },

    async batchSetFavorite(ids: string[], isFavorite: boolean): Promise<ApiResponse<{
        successCount: number;
        failedCount: number;
        results: { id: string; success: boolean; error?: string }[];
    }>> {
        const response = await apiClient.post('/conversations/batch', {
            action: 'set_favorite',
            conversationIds: ids,
            params: { isFavorite },
        });
        return response.data;
    },
};
