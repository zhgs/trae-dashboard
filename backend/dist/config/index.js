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
exports.validatePathConfig = exports.validateConfig = exports.DEFAULT_PATHS = exports.DEFAULT_CONFIG = exports.ConfigManager = void 0;
var configManager_1 = require("./configManager");
Object.defineProperty(exports, "ConfigManager", { enumerable: true, get: function () { return configManager_1.ConfigManager; } });
var defaults_1 = require("./defaults");
Object.defineProperty(exports, "DEFAULT_CONFIG", { enumerable: true, get: function () { return defaults_1.DEFAULT_CONFIG; } });
Object.defineProperty(exports, "DEFAULT_PATHS", { enumerable: true, get: function () { return defaults_1.DEFAULT_PATHS; } });
var schema_1 = require("./schema");
Object.defineProperty(exports, "validateConfig", { enumerable: true, get: function () { return schema_1.validateConfig; } });
Object.defineProperty(exports, "validatePathConfig", { enumerable: true, get: function () { return schema_1.validatePathConfig; } });
__exportStar(require("./configManager"), exports);
//# sourceMappingURL=index.js.map