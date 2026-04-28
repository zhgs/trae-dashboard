export const DEFAULT_CONFIG: AppConfig = {
    paths: [],
    watcher: {
        enabled: false,
        usePolling: false,
        pollingInterval: 5000,
    },
    database: {
        backupOnStart: false,
        autoBackupInterval: 86400000,
    },
    version: '1.0.0',
    updatedAt: Date.now(),
};

export const DEFAULT_PATHS = {
    windows: '%APPDATA%\\Trae CN\\User\\workspaceStorage',
    darwin: '~/Library/Application Support/Trae CN/User/workspaceStorage',
    linux: '~/.config/Trae CN/User/workspaceStorage',
};

import { AppConfig } from '../types';
