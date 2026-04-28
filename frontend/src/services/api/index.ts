import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { ApiResponse, PaginatedResponse } from '@/types';

const API_BASE_URL = '/api';

export interface ApiError {
    code: string;
    message: string;
    details?: any;
}

export const createApiClient = (): AxiosInstance => {
    const client = axios.create({
        baseURL: API_BASE_URL,
        timeout: 60000,
        headers: {
            'Content-Type': 'application/json',
        },
    });

    client.interceptors.response.use(
        (response) => response,
        (error) => {
            console.error('API Error:', error);
            return Promise.reject(error);
        }
    );

    return client;
};

export const apiClient = createApiClient();

export async function handleApiCall<T>(
    apiCall: () => Promise<{ data: ApiResponse<T> }>
): Promise<{ data: T | null; error: ApiError | null }> {
    try {
        const response = await apiCall();
        const result = response.data;

        if (result.success) {
            return { data: result.data, error: null };
        } else {
            const error = 'error' in result ? result.error : {
                code: 'UNKNOWN_ERROR',
                message: '未知错误',
            };
            console.error('API Business Error:', error);
            return { data: null, error };
        }
    } catch (error: any) {
        console.error('Network Error:', error);
        return {
            data: null,
            error: {
                code: 'NETWORK_ERROR',
                message: error.message || '网络请求失败，请检查网络连接',
            },
        };
    }
}

export * from './conversations';
export * from './search';
export * from './config';
export * from './scan';
export * from './backup';
export * from './logs';
