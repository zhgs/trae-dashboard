# API 接口规范

## 一、统一响应格式

### 1.1 成功响应

```json
{
  "success": true,
  "data": {
    // 响应数据
  }
}
```

### 1.2 错误响应

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "参数校验失败",
    "details": {
      "path": "必填字段"
    }
  }
}
```

### 1.3 错误码定义

| 错误码 | 说明 | HTTP 状态码 |
|--------|------|-------------|
| `VALIDATION_ERROR` | 参数校验失败 | 400 |
| `NOT_FOUND` | 资源不存在 | 404 |
| `FORBIDDEN` | 禁止访问 | 403 |
| `CONFLICT` | 资源冲突 | 409 |
| `INTERNAL_ERROR` | 服务器内部错误 | 500 |
| `DATABASE_ERROR` | 数据库操作失败 | 500 |
| `FILE_NOT_FOUND` | 文件不存在 | 404 |
| `PERMISSION_DENIED` | 权限不足 | 403 |

---

## 二、配置接口 (/api/config)

### 2.1 获取配置

**GET** `/api/config`

**请求参数：** 无

**响应示例：**
```json
{
  "success": true,
  "data": {
    "paths": [
      {
        "id": "path-1",
        "path": "/Users/xxx/Library/Application Support/Trae CN/User/workspaceStorage",
        "type": "default",
        "enabled": true,
        "isValid": true,
        "createdAt": 1714000000000
      },
      {
        "id": "path-2",
        "path": "/custom/workspaces",
        "type": "custom",
        "enabled": false,
        "isValid": false,
        "createdAt": 1714000000000
      }
    ],
    "watcher": {
      "enabled": true,
      "usePolling": false,
      "pollingInterval": 5000
    },
    "database": {
      "backupOnStart": false
    },
    "version": "1.0.0",
    "updatedAt": 1714000000000
  }
}
```

---

### 2.2 更新配置

**PUT** `/api/config`

**请求体：**
```json
{
  "watcher": {
    "enabled": true,
    "usePolling": true,
    "pollingInterval": 10000
  },
  "database": {
    "backupOnStart": true
  }
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "paths": [/* ... */],
    "watcher": {
      "enabled": true,
      "usePolling": true,
      "pollingInterval": 10000
    },
    "database": {
      "backupOnStart": true
    }
  }
}
```

---

### 2.3 添加自定义路径

**POST** `/api/config/paths`

**请求体：**
```json
{
  "path": "/Users/xxx/custom/workspaces"
}
```

**请求参数验证：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| path | string | 是 | 自定义路径，必须是绝对路径 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "pathId": "path-3",
    "validation": {
      "valid": true,
      "exists": true,
      "readable": true,
      "hasWorkspaces": true,
      "workspaceCount": 5
    }
  }
}
```

**错误响应示例：**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "路径不存在或无法访问",
    "details": {
      "path": "/Users/xxx/custom/workspaces",
      "reason": "ENOENT: no such file or directory"
    }
  }
}
```

---

### 2.4 删除自定义路径

**DELETE** `/api/config/paths/:pathId`

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| pathId | string | 路径 ID |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "pathId": "path-3"
  }
}
```

**注意：** 默认路径无法删除，只能禁用。

---

### 2.5 启用/禁用路径

**PATCH** `/api/config/paths/:pathId/toggle`

**请求体：**
```json
{
  "enabled": false
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "pathId": "path-1",
    "enabled": false
  }
}
```

---

### 2.6 验证路径

**POST** `/api/config/paths/validate`

**请求体：**
```json
{
  "path": "/Users/xxx/custom/workspaces"
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "exists": true,
    "readable": true,
    "hasWorkspaces": true,
    "workspaceCount": 5,
    "workspaces": [
      {
        "path": "/Users/xxx/custom/workspaces/abc123",
        "dbPath": "/Users/xxx/custom/workspaces/abc123/state.vscdb"
      }
    ]
  }
}
```

---

## 三、扫描接口 (/api/scan)

### 3.1 开始扫描

**POST** `/api/scan/start`

**请求体（可选）：**
```json
{
  "paths": ["path-1", "path-2"]
}
```

**请求参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| paths | string[] | 否 | 指定扫描的路径 ID 列表，不指定则扫描所有启用的路径 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "scanId": "scan-abc123def456",
    "status": "running",
    "startedAt": 1714000000000,
    "targetPaths": [
      {
        "pathId": "path-1",
        "path": "/Users/xxx/Library/Application Support/Trae CN/User/workspaceStorage"
      }
    ]
  }
}
```

**WebSocket 推送：**

扫描过程中会通过 WebSocket 推送进度：
```json
{
  "type": "scan_progress",
  "timestamp": 1714000000000,
  "data": {
    "scanId": "scan-abc123def456",
    "current": 15,
    "total": 50,
    "workspace": {
      "id": "ws-1",
      "path": "/path/to/workspace",
      "projectName": "my-project"
    }
  }
}
```

---

### 3.2 获取扫描状态

**GET** `/api/scan/status/:scanId`

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| scanId | string | 扫描 ID |

**响应示例（进行中）：**
```json
{
  "success": true,
  "data": {
    "scanId": "scan-abc123def456",
    "status": "running",
    "progress": {
      "current": 15,
      "total": 50
    },
    "workspaces": [
      {
        "workspaceId": "ws-1",
        "path": "/path/to/workspace",
        "projectName": "my-project",
        "conversationCount": 3
      }
    ],
    "stats": {
      "totalWorkspaces": 10,
      "completedWorkspaces": 3,
      "totalConversations": 15,
      "newConversations": 5,
      "skippedFiles": 0,
      "errors": 0
    },
    "startedAt": 1714000000000
  }
}
```

**响应示例（已完成）：**
```json
{
  "success": true,
  "data": {
    "scanId": "scan-abc123def456",
    "status": "completed",
    "progress": {
      "current": 50,
      "total": 50
    },
    "stats": {
      "totalWorkspaces": 10,
      "completedWorkspaces": 10,
      "totalConversations": 156,
      "newConversations": 23,
      "updatedConversations": 5,
      "skippedFiles": 2,
      "errors": 0
    },
    "startedAt": 1714000000000,
    "completedAt": 1714000030000,
    "duration": 30000
  }
}
```

**响应示例（出错）：**
```json
{
  "success": true,
  "data": {
    "scanId": "scan-abc123def456",
    "status": "error",
    "error": {
      "code": "DATABASE_ERROR",
      "message": "无法打开数据库文件",
      "details": {
        "path": "/path/to/state.vscdb"
      }
    },
    "startedAt": 1714000000000,
    "failedAt": 1714000010000
  }
}
```

---

### 3.3 获取扫描历史

**GET** `/api/scan/history`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| limit | number | 20 | 返回数量 |
| offset | number | 0 | 偏移量 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "scanId": "scan-abc123def456",
        "status": "completed",
        "stats": {
          "totalWorkspaces": 10,
          "totalConversations": 156,
          "newConversations": 23
        },
        "startedAt": 1714000000000,
        "completedAt": 1714000030000
      }
    ],
    "total": 50,
    "limit": 20,
    "offset": 0
  }
}
```

---

## 四、会话接口 (/api/conversations)

### 4.1 获取会话列表

**GET** `/api/conversations`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| page | number | 1 | 页码 |
| pageSize | number | 20 | 每页数量，最大 100 |
| workspaceId | string | - | 工作区 ID 筛选 |
| projectName | string | - | 项目名筛选（模糊匹配） |
| isFavorite | boolean | - | 是否收藏筛选 |
| tags | string | - | 标签筛选，多个用逗号分隔 |
| startDate | number | - | 开始时间戳（毫秒） |
| endDate | number | - | 结束时间戳（毫秒） |
| sortBy | string | 'created_at' | 排序字段：created_at, updated_at, message_count |
| sortOrder | string | 'desc' | 排序方向：asc, desc |
| searchKeyword | string | - | 关键词搜索（标题和预览） |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "conv-abc123",
        "workspaceId": "ws-1",
        "projectName": "my-project",
        "title": "如何实现 React Hooks？",
        "createdAt": 1714000000000,
        "updatedAt": 1714000500000,
        "messageCount": 15,
        "isFavorite": true,
        "tags": ["react", "frontend", "hooks"],
        "preview": "用户：请问如何实现自定义 React Hooks？\nAI：要实现自定义 Hooks..."
      }
    ],
    "total": 156,
    "page": 1,
    "pageSize": 20,
    "totalPages": 8,
    "filterSummary": {
      "isFavorite": true,
      "tags": ["react"]
    }
  }
}
```

---

### 4.2 获取会话详情

**GET** `/api/conversations/:id`

**路径参数：**
| 参数 | 类型 | 说明 |
|------|------|------|
| id | string | 会话 ID |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": "conv-abc123",
      "workspaceId": "ws-1",
      "projectName": "my-project",
      "workspacePath": "/path/to/workspace",
      "title": "如何实现 React Hooks？",
      "createdAt": 1714000000000,
      "updatedAt": 1714000500000,
      "messageCount": 15,
      "isFavorite": true,
      "tags": ["react", "frontend"],
      "rawKey": "chat:abc123xyz"
    },
    "messages": [
      {
        "id": "msg-1",
        "role": "user",
        "content": "请问如何实现自定义 React Hooks？",
        "timestamp": 1714000000000,
        "index": 0
      },
      {
        "id": "msg-2",
        "role": "assistant",
        "content": "要实现自定义 React Hooks，你需要遵循以下规则：\n\n1. 命名以 \"use\" 开头\n2. 只能在函数组件中调用\n\n```typescript\nfunction useCustomHook() {\n  const [state, setState] = useState();\n  return state;\n}\n```",
        "timestamp": 1714000010000,
        "index": 1
      }
    ],
    "navigation": {
      "prevId": "conv-prev",
      "nextId": "conv-next"
    }
  }
}
```

**错误响应：**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "会话不存在",
    "details": {
      "id": "conv-not-exist"
    }
  }
}
```

---

### 4.3 设置收藏状态

**PATCH** `/api/conversations/:id/favorite`

**请求体：**
```json
{
  "isFavorite": true
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "id": "conv-abc123",
    "isFavorite": true,
    "updatedAt": 1714000000000
  }
}
```

---

### 4.4 设置标签

**PATCH** `/api/conversations/:id/tags`

**请求体：**
```json
{
  "tags": ["react", "frontend", "hooks"]
}
```

**请求参数验证：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| tags | string[] | 是 | 标签数组，最多 10 个标签，每个标签不超过 50 字符 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "id": "conv-abc123",
    "tags": ["react", "frontend", "hooks"],
    "updatedAt": 1714000000000
  }
}
```

---

### 4.5 批量操作（可选）

**POST** `/api/conversations/batch`

**请求体：**
```json
{
  "action": "set_favorite",
  "conversationIds": ["conv-1", "conv-2", "conv-3"],
  "params": {
    "isFavorite": true
  }
}
```

**支持的操作：**
| action | 说明 | params |
|--------|------|--------|
| set_favorite | 批量设置收藏 | { isFavorite: boolean } |
| add_tags | 批量添加标签 | { tags: string[] } |
| remove_tags | 批量移除标签 | { tags: string[] } |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "successCount": 3,
    "failedCount": 0,
    "results": [
      { "id": "conv-1", "success": true },
      { "id": "conv-2", "success": true },
      { "id": "conv-3", "success": true }
    ]
  }
}
```

---

## 五、搜索接口 (/api/search)

### 5.1 全文搜索

**GET** `/api/search`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| q | string | - | **必填** 搜索关键词 |
| workspaceId | string | - | 工作区 ID 筛选 |
| isFavorite | boolean | - | 是否收藏筛选 |
| startDate | number | - | 开始时间戳 |
| endDate | number | - | 结束时间戳 |
| page | number | 1 | 页码 |
| pageSize | number | 20 | 每页数量 |
| highlight | boolean | true | 是否返回高亮片段 |
| snippetLength | number | 100 | 片段长度 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "query": "react hooks",
    "items": [
      {
        "id": "conv-abc123",
        "projectName": "my-project",
        "title": "如何实现 React Hooks？",
        "createdAt": 1714000000000,
        "updatedAt": 1714000500000,
        "messageCount": 15,
        "isFavorite": true,
        "tags": ["react", "frontend"],
        "snippet": "...如何实现自定义 <mark>React</mark> <mark>Hooks</mark>？\nAI：要实现自定义 <mark>Hooks</mark>...",
        "matchScore": 0.95,
        "matchedMessages": [
          {
            "index": 0,
            "role": "user",
            "snippet": "请问如何实现自定义 <mark>React</mark> <mark>Hooks</mark>？"
          },
          {
            "index": 1,
            "role": "assistant",
            "snippet": "要实现自定义 <mark>Hooks</mark>，你需要遵循以下规则..."
          }
        ]
      }
    ],
    "total": 23,
    "page": 1,
    "pageSize": 20,
    "totalPages": 2,
    "searchTime": 45
  }
}
```

---

### 5.2 获取所有标签

**GET** `/api/search/tags`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "tags": [
      { "name": "react", "count": 45 },
      { "name": "frontend", "count": 32 },
      { "name": "typescript", "count": 28 },
      { "name": "nodejs", "count": 15 }
    ]
  }
}
```

---

### 5.3 获取所有项目

**GET** `/api/search/projects`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "projects": [
      { "name": "my-project", "count": 45, "workspaceId": "ws-1" },
      { "name": "backend-api", "count": 32, "workspaceId": "ws-2" },
      { "name": "frontend-app", "count": 28, "workspaceId": "ws-3" }
    ]
  }
}
```

---

## 六、统计接口 (/api/stats)

### 6.1 获取基本统计

**GET** `/api/stats`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "totalConversations": 156,
    "totalMessages": 2345,
    "totalWorkspaces": 12,
    "favoriteCount": 34,
    "tagCount": 18,
    "lastParsedAt": 1714000000000,
    
    "topProjects": [
      { "name": "my-project", "count": 45 },
      { "name": "backend-api", "count": 32 }
    ],
    
    "topTags": [
      { "name": "react", "count": 45 },
      { "name": "frontend", "count": 32 }
    ],
    
    "weeklyTrend": [
      { "date": "2024-04-20", "count": 5 },
      { "date": "2024-04-21", "count": 8 },
      { "date": "2024-04-22", "count": 12 },
      { "date": "2024-04-23", "count": 6 },
      { "date": "2024-04-24", "count": 9 },
      { "date": "2024-04-25", "count": 15 },
      { "date": "2024-04-26", "count": 7 }
    ]
  }
}
```

---

### 6.2 获取详细统计

**GET** `/api/stats/detail`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "conversations": {
      "total": 156,
      "today": 5,
      "thisWeek": 62,
      "thisMonth": 145,
      "favorites": 34,
      "withTags": 56
    },
    "messages": {
      "total": 2345,
      "averagePerConversation": 15,
      "userMessages": 1234,
      "assistantMessages": 1111
    },
    "workspaces": {
      "total": 12,
      "active": 8,
      "withConversations": 10
    },
    "database": {
      "size": 15234567,
      "lastBackupAt": 1713900000000,
      "ftsSize": 8234567
    }
  }
}
```

---

## 七、导出接口 (/api/export)

### 7.1 导出数据

**POST** `/api/export`

**请求体：**
```json
{
  "format": "markdown",
  "conversationIds": ["conv-1", "conv-2", "conv-3"],
  "options": {
    "includeMetadata": true,
    "prettyPrint": true,
    "includeRawData": false
  }
}
```

**请求参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| format | string | 是 | 导出格式：txt, markdown, json |
| conversationIds | string[] | 否 | 指定会话 ID 列表，不指定则导出全部 |
| options.includeMetadata | boolean | 否 | 是否包含元数据（项目名、时间等） |
| options.prettyPrint | boolean | 否 | 是否格式化输出（JSON 格式有效） |
| options.includeRawData | boolean | 否 | 是否包含原始数据 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "downloadUrl": "/api/export/download/trae-conversations-20240426-120000.md",
    "filename": "trae-conversations-20240426-120000.md",
    "format": "markdown",
    "count": 3,
    "size": 15234,
    "createdAt": 1714000000000
  }
}
```

---

### 7.2 下载导出文件

**GET** `/api/export/download/:filename`

**响应：** 文件流，Content-Type 根据格式设置

| 格式 | Content-Type |
|------|--------------|
| txt | text/plain |
| markdown | text/markdown |
| json | application/json |

---

### 7.3 获取导出历史

**GET** `/api/export/history`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| limit | number | 20 | 返回数量 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "filename": "trae-conversations-20240426-120000.md",
        "format": "markdown",
        "count": 156,
        "size": 2534567,
        "createdAt": 1714000000000,
        "downloadUrl": "/api/export/download/trae-conversations-20240426-120000.md"
      }
    ],
    "total": 10
  }
}
```

---

## 八、备份接口 (/api/backup)

### 8.1 获取备份列表

**GET** `/api/backup/list`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "backups": [
      {
        "id": "backup-abc123",
        "name": "backup-20240426-120000",
        "description": "手动备份",
        "size": 25345678,
        "createdAt": 1714000000000,
        "filePath": "/data/backups/backup-20240426-120000.db"
      }
    ],
    "total": 5
  }
}
```

---

### 8.2 创建备份

**POST** `/api/backup/create`

**请求体（可选）：**
```json
{
  "name": "my-custom-backup",
  "description": "重要数据备份"
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "backup": {
      "id": "backup-xyz789",
      "name": "my-custom-backup",
      "description": "重要数据备份",
      "size": 25345678,
      "createdAt": 1714000000000
    }
  }
}
```

---

### 8.3 恢复备份

**POST** `/api/backup/restore/:backupId`

**请求体：**
```json
{
  "confirm": true
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "restored": true,
    "backupId": "backup-abc123",
    "restoredAt": 1714000000000
  }
}
```

---

### 8.4 删除备份

**DELETE** `/api/backup/:backupId`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "deleted": true,
    "backupId": "backup-abc123"
  }
}
```

---

### 8.5 重置数据库

**POST** `/api/backup/reset`

**请求体：**
```json
{
  "confirm": true,
  "backupFirst": true
}
```

**请求参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| confirm | boolean | 是 | 确认重置（防止误操作） |
| backupFirst | boolean | 否 | 是否在重置前自动备份 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "reset": true,
    "backupCreated": true,
    "backupId": "backup-auto-xyz789",
    "resetAt": 1714000000000
  }
}
```

---

## 九、日志接口 (/api/logs)

### 9.1 获取日志列表

**GET** `/api/logs`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| level | string | - | 日志级别：debug, info, warn, error |
| module | string | - | 来源模块 |
| startDate | number | - | 开始时间戳 |
| endDate | number | - | 结束时间戳 |
| page | number | 1 | 页码 |
| pageSize | number | 50 | 每页数量 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": 1,
        "timestamp": 1714000000000,
        "level": "info",
        "module": "parser",
        "message": "成功解析会话 conv-abc123",
        "details": {
          "workspaceId": "ws-1",
          "messageCount": 15
        }
      },
      {
        "id": 2,
        "timestamp": 1714000005000,
        "level": "warn",
        "module": "scanner",
        "message": "跳过损坏的数据库文件",
        "details": {
          "path": "/path/to/corrupt.db",
          "error": "SQLITE_CORRUPT"
        }
      }
    ],
    "total": 156,
    "page": 1,
    "pageSize": 50,
    "totalPages": 4
  }
}
```

---

### 9.2 获取日志统计

**GET** `/api/logs/stats`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "total": 156,
    "byLevel": {
      "debug": 45,
      "info": 78,
      "warn": 23,
      "error": 10
    },
    "byModule": {
      "parser": 45,
      "scanner": 32,
      "watcher": 28,
      "store": 25,
      "api": 26
    },
    "today": 12,
    "thisWeek": 89
  }
}
```

---

### 9.3 清除日志

**DELETE** `/api/logs`

**查询参数：**
| 参数 | 类型 | 默认值 | 说明 |
|------|------|---------|------|
| olderThan | number | - | 清除早于此时间戳的日志，不指定则清除全部 |

**响应示例：**
```json
{
  "success": true,
  "data": {
    "deleted": 100,
    "remaining": 56
  }
}
```

---

### 9.4 导出日志

**POST** `/api/logs/export`

**请求体：**
```json
{
  "format": "json",
  "level": "error",
  "startDate": 1713900000000,
  "endDate": 1714000000000
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "downloadUrl": "/api/logs/download/logs-20240426-error.json",
    "filename": "logs-20240426-error.json",
    "format": "json",
    "count": 10,
    "size": 5234
  }
}
```

---

## 十、监听接口 (/api/watcher)

### 10.1 获取监听状态

**GET** `/api/watcher/status`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "isWatching": true,
    "watchedPaths": [
      {
        "pathId": "path-1",
        "path": "/Users/xxx/Library/Application Support/Trae CN/User/workspaceStorage",
        "status": "active"
      }
    ],
    "config": {
      "usePolling": false,
      "pollingInterval": 5000
    },
    "stats": {
      "eventsReceived": 156,
      "eventsProcessed": 145,
      "lastActiveAt": 1714000000000
    },
    "lastEvent": {
      "type": "file_modified",
      "path": "/path/to/state.vscdb",
      "timestamp": 1714000000000
    }
  }
}
```

---

### 10.2 启动监听

**POST** `/api/watcher/start`

**请求体（可选）：**
```json
{
  "paths": ["path-1", "path-2"],
  "usePolling": false,
  "pollingInterval": 5000
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "started": true,
    "isWatching": true,
    "watchedPaths": ["path-1", "path-2"]
  }
}
```

---

### 10.3 停止监听

**POST** `/api/watcher/stop`

**响应示例：**
```json
{
  "success": true,
  "data": {
    "stopped": true,
    "isWatching": false
  }
}
```

---

### 10.4 更新监听配置

**PATCH** `/api/watcher/config`

**请求体：**
```json
{
  "usePolling": true,
  "pollingInterval": 10000
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "config": {
      "usePolling": true,
      "pollingInterval": 10000
    },
    "restartRequired": true
  }
}
```

---

## 十一、WebSocket 消息协议

### 11.1 连接地址

```
ws://localhost:8080/ws
```

### 11.2 消息格式

```json
{
  "type": "message_type",
  "timestamp": 1714000000000,
  "data": { /* 消息数据 */ }
}
```

### 11.3 服务端推送消息

#### scan_progress - 扫描进度

```json
{
  "type": "scan_progress",
  "timestamp": 1714000000000,
  "data": {
    "scanId": "scan-abc123",
    "current": 15,
    "total": 50,
    "workspace": {
      "id": "ws-1",
      "path": "/path/to/workspace",
      "projectName": "my-project"
    }
  }
}
```

#### scan_complete - 扫描完成

```json
{
  "type": "scan_complete",
  "timestamp": 1714000000000,
  "data": {
    "scanId": "scan-abc123",
    "stats": {
      "totalWorkspaces": 10,
      "totalConversations": 156,
      "newConversations": 23,
      "errors": 0
    },
    "duration": 30000
  }
}
```

#### watcher_event - 文件监听事件

```json
{
  "type": "watcher_event",
  "timestamp": 1714000000000,
  "data": {
    "eventType": "file_modified",
    "path": "/path/to/state.vscdb",
    "workspaceId": "ws-1"
  }
}
```

#### new_conversation - 新增会话

```json
{
  "type": "new_conversation",
  "timestamp": 1714000000000,
  "data": {
    "conversation": {
      "id": "conv-new",
      "projectName": "my-project",
      "title": "新会话标题",
      "createdAt": 1714000000000,
      "messageCount": 3,
      "isFavorite": false,
      "tags": [],
      "preview": "用户消息预览..."
    }
  }
}
```

#### error - 错误通知

```json
{
  "type": "error",
  "timestamp": 1714000000000,
  "data": {
    "source": "parser",
    "message": "解析文件失败",
    "details": {
      "path": "/path/to/state.vscdb",
      "error": "SQLITE_CORRUPT"
    }
  }
}
```

### 11.4 客户端发送消息

#### subscribe - 订阅事件

```json
{
  "type": "subscribe",
  "data": {
    "events": ["scan_progress", "new_conversation"]
  }
}
```

#### unsubscribe - 取消订阅

```json
{
  "type": "unsubscribe",
  "data": {
    "events": ["scan_progress"]
  }
}
```

#### ping - 心跳检测

```json
{
  "type": "ping"
}
```

**服务端响应 pong：**
```json
{
  "type": "pong",
  "timestamp": 1714000000000
}
```

### 11.5 连接状态

| 状态 | 说明 |
|------|------|
| 连接中 | 正在建立 WebSocket 连接 |
| 已连接 | 连接成功，可以收发消息 |
| 断开连接 | 连接已断开，需要重新连接 |

### 11.6 重连策略

- 自动重连：连接断开后自动尝试重连
- 指数退避：重连间隔逐渐增加（1s, 2s, 4s, 8s, 最大 30s）
- 最大重试次数：无限重试（或可配置）

---

## 十二、HTTP 状态码

| 状态码 | 说明 | 使用场景 |
|--------|------|----------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 204 | No Content | 请求成功但无返回内容 |
| 400 | Bad Request | 参数校验失败 |
| 404 | Not Found | 资源不存在 |
| 409 | Conflict | 资源冲突 |
| 500 | Internal Server Error | 服务器内部错误 |
| 503 | Service Unavailable | 服务暂不可用 |

---

## 十三、CORS 配置

前端开发服务器（Vite 默认 5173 端口）和后端服务器（8080 端口）需要跨域配置。

### 允许的来源

```
http://localhost:5173    # Vite 开发服务器
http://localhost:8080    # 生产环境同一端口
http://127.0.0.1:5173
http://127.0.0.1:8080
```

### 允许的方法

```
GET, POST, PUT, PATCH, DELETE, OPTIONS
```

### 允许的头部

```
Content-Type, Authorization, X-Requested-With
```

---

## 十四、API 版本控制

当前版本：v1

### 版本策略

- URL 路径版本：`/api/v1/...`
- 或请求头版本：`Accept: application/vnd.trae-dashboard.v1+json`

### 向后兼容

- 新版本发布时，旧版本 API 保留至少 3 个月
- 破坏性变更需要提前通知
- 文档中明确标注废弃的 API

---

## 十五、请求示例

### 使用 cURL

```bash
# 获取会话列表
curl "http://localhost:8080/api/conversations?page=1&pageSize=20&isFavorite=true"

# 开始扫描
curl -X POST "http://localhost:8080/api/scan/start" \
  -H "Content-Type: application/json" \
  -d '{"paths": ["path-1"]}'

# 全文搜索
curl "http://localhost:8080/api/search?q=react%20hooks&pageSize=10"
```

### 使用 JavaScript (fetch)

```javascript
// 获取配置
const response = await fetch('/api/config');
const result = await response.json();

// 更新收藏状态
await fetch(`/api/conversations/${convId}/favorite`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ isFavorite: true })
});

// WebSocket 连接
const ws = new WebSocket('ws://localhost:8080/ws');

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.type === 'new_conversation') {
    console.log('新会话:', message.data.conversation);
  }
};

// 订阅事件
ws.send(JSON.stringify({
  type: 'subscribe',
  data: { events: ['new_conversation', 'scan_progress'] }
}));
```

---

## 十六、错误处理最佳实践

### 前端处理示例

```typescript
interface ApiError {
  code: string;
  message: string;
  details?: any;
}

async function handleApiCall<T>(
  apiCall: () => Promise<Response>
): Promise<{ data: T | null; error: ApiError | null }> {
  try {
    const response = await apiCall();
    const result = await response.json();
    
    if (result.success) {
      return { data: result.data, error: null };
    } else {
      // 业务错误
      console.error('API Error:', result.error);
      return { data: null, error: result.error };
    }
  } catch (error) {
    // 网络错误
    console.error('Network Error:', error);
    return {
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message: '网络请求失败，请检查网络连接'
      }
    };
  }
}

// 使用示例
const { data, error } = await handleApiCall(() => 
  fetch('/api/conversations')
);

if (error) {
  // 显示错误提示
  message.error(error.message);
} else if (data) {
  // 处理数据
  console.log(data.items);
}
```

### 常见错误码及处理建议

| 错误码 | 处理建议 |
|--------|----------|
| VALIDATION_ERROR | 提示用户检查输入参数 |
| NOT_FOUND | 提示资源不存在或已删除 |
| CONFLICT | 提示资源已存在，建议刷新 |
| INTERNAL_ERROR | 提示服务器错误，建议稍后重试 |
| DATABASE_ERROR | 提示数据库操作失败，建议检查日志 |
| NETWORK_ERROR | 提示网络问题，建议检查连接 |
