import { create } from 'zustand';
import { DashboardStats, ScanState, AppConfig } from '@/types';

interface AppState {
    initialized: boolean;
    version: string;

    isWatching: boolean;
    watchedPaths: string[];

    stats: DashboardStats | null;
    statsLoading: boolean;

    scanState: ScanState | null;
    currentScanId: string | null;

    config: AppConfig | null;
    configLoading: boolean;

    initialize: () => Promise<void>;
    toggleWatcher: (enabled: boolean) => void;
    refreshStats: () => Promise<void>;
    setScanState: (scanId: string, state: ScanState) => void;
    clearScanState: () => void;
    setConfig: (config: AppConfig) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
    initialized: false,
    version: '1.0.0',

    isWatching: false,
    watchedPaths: [],

    stats: null,
    statsLoading: false,

    scanState: null,
    currentScanId: null,

    config: null,
    configLoading: false,

    initialize: async () => {
        set({ initialized: true });
    },

    toggleWatcher: (enabled: boolean) => {
        set({ isWatching: enabled });
    },

    refreshStats: async () => {
        set({ statsLoading: true });
        try {
            const { statsApi } = await import('@/services/api');
            const response = await statsApi.getStats();
            if (response.success) {
                set({ stats: response.data });
            }
        } catch (error) {
            console.error('Failed to refresh stats:', error);
        } finally {
            set({ statsLoading: false });
        }
    },

    setScanState: (scanId: string, state: ScanState) => {
        set({ currentScanId: scanId, scanState: state });
    },

    clearScanState: () => {
        set({ currentScanId: null, scanState: null });
    },

    setConfig: (config: AppConfig) => {
        set({ config });
    },
}));
