"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLogsRouter = exports.createBackupRouter = exports.createStatsRouter = exports.createSearchRouter = exports.createConversationsRouter = exports.createScanRouter = exports.createConfigRouter = void 0;
var config_1 = require("./config");
Object.defineProperty(exports, "createConfigRouter", { enumerable: true, get: function () { return config_1.createConfigRouter; } });
var scan_1 = require("./scan");
Object.defineProperty(exports, "createScanRouter", { enumerable: true, get: function () { return scan_1.createScanRouter; } });
var conversations_1 = require("./conversations");
Object.defineProperty(exports, "createConversationsRouter", { enumerable: true, get: function () { return conversations_1.createConversationsRouter; } });
var search_1 = require("./search");
Object.defineProperty(exports, "createSearchRouter", { enumerable: true, get: function () { return search_1.createSearchRouter; } });
var stats_1 = require("./stats");
Object.defineProperty(exports, "createStatsRouter", { enumerable: true, get: function () { return stats_1.createStatsRouter; } });
var backup_1 = require("./backup");
Object.defineProperty(exports, "createBackupRouter", { enumerable: true, get: function () { return backup_1.createBackupRouter; } });
var logs_1 = require("./logs");
Object.defineProperty(exports, "createLogsRouter", { enumerable: true, get: function () { return logs_1.createLogsRouter; } });
__exportStar(require("./config"), exports);
__exportStar(require("./scan"), exports);
__exportStar(require("./conversations"), exports);
__exportStar(require("./search"), exports);
__exportStar(require("./stats"), exports);
__exportStar(require("./backup"), exports);
__exportStar(require("./logs"), exports);
//# sourceMappingURL=index.js.map