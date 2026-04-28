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
exports.BackupManager = exports.SearchStore = exports.MessageStore = exports.ConversationStore = exports.DatabaseManager = void 0;
var database_1 = require("./database");
Object.defineProperty(exports, "DatabaseManager", { enumerable: true, get: function () { return database_1.DatabaseManager; } });
var conversationStore_1 = require("./conversationStore");
Object.defineProperty(exports, "ConversationStore", { enumerable: true, get: function () { return conversationStore_1.ConversationStore; } });
var messageStore_1 = require("./messageStore");
Object.defineProperty(exports, "MessageStore", { enumerable: true, get: function () { return messageStore_1.MessageStore; } });
var searchStore_1 = require("./searchStore");
Object.defineProperty(exports, "SearchStore", { enumerable: true, get: function () { return searchStore_1.SearchStore; } });
var backupManager_1 = require("./backupManager");
Object.defineProperty(exports, "BackupManager", { enumerable: true, get: function () { return backupManager_1.BackupManager; } });
__exportStar(require("./database"), exports);
__exportStar(require("./conversationStore"), exports);
__exportStar(require("./messageStore"), exports);
__exportStar(require("./searchStore"), exports);
__exportStar(require("./backupManager"), exports);
//# sourceMappingURL=index.js.map