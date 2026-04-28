import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserSettingsState {
    theme: 'light' | 'dark' | 'auto';
    language: 'zh-CN' | 'en-US';

    conversationList: {
        pageSize: number;
        defaultSort: {
            field: 'created_at' | 'updated_at' | 'message_count';
            order: 'asc' | 'desc';
        };
    };

    search: {
        autoSearch: boolean;
        debounceMs: number;
        highlightResults: boolean;
    };

    messages: {
        showTime: boolean;
        codeTheme: 'github' | 'dracula' | 'vs';
    };

    updateSettings: (settings: Partial<UserSettingsState>) => void;
    resetSettings: () => void;
}

const DEFAULT_SETTINGS: Omit<UserSettingsState, 'updateSettings' | 'resetSettings'> = {
    theme: 'light',
    language: 'zh-CN',
    conversationList: {
        pageSize: 20,
        defaultSort: {
            field: 'created_at',
            order: 'desc',
        },
    },
    search: {
        autoSearch: true,
        debounceMs: 300,
        highlightResults: true,
    },
    messages: {
        showTime: true,
        codeTheme: 'github',
    },
};

export const useUserSettingsStore = create<UserSettingsState>()(
    persist(
        (set) => ({
            ...DEFAULT_SETTINGS,

            updateSettings: (settings) => {
                set((state) => ({
                    ...state,
                    ...settings,
                    conversationList: {
                        ...state.conversationList,
                        ...settings.conversationList,
                    },
                    search: {
                        ...state.search,
                        ...settings.search,
                    },
                    messages: {
                        ...state.messages,
                        ...settings.messages,
                    },
                }));
            },

            resetSettings: () => {
                set(DEFAULT_SETTINGS);
            },
        }),
        {
            name: 'trae-dashboard-settings',
        }
    )
);
