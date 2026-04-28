"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PATHS = exports.DEFAULT_CONFIG = void 0;
exports.DEFAULT_CONFIG = {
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
exports.DEFAULT_PATHS = {
    windows: '%APPDATA%\\Trae CN\\User\\workspaceStorage',
    darwin: '~/Library/Application Support/Trae CN/User/workspaceStorage',
    linux: '~/.config/Trae CN/User/workspaceStorage',
};
//# sourceMappingURL=defaults.js.map