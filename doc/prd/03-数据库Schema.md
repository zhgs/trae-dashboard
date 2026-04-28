# 数据库 Schema 设计

## 一、数据库概述

### 1.1 数据库选择

- **类型**：SQLite (嵌入式数据库)
- **版本**：SQLite 3.x (支持 FTS5)
- **特点**：
  - 零配置，无需安装
  - 单文件存储，易于备份
  - 支持 FTS5 全文索引
  - 支持事务

### 1.2 数据库文件位置

```
backend/data/
├── app.db              # 主应用数据库
├── config.json         # 配置文件
├── backups/            # 备份目录
│   └── backup-*.db
└── logs/               # 日志目录
```

---

## 二、核心表设计

### 2.1 工作区表 (workspaces)

存储扫描到的工作区信息。

```sql
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,                    -- 工作区唯一ID（路径哈希）
  path TEXT NOT NULL UNIQUE,              -- 完整路径
  project_name TEXT,                       -- 项目名（推断或用户设置）
  db_path TEXT NOT NULL,                   -- state.vscdb 完整路径
  last_scanned_at INTEGER,                 -- 最后扫描时间戳
  last_modified_at INTEGER,                -- 最后修改时间戳
  is_enabled INTEGER DEFAULT 1,            -- 是否启用扫描 (0/1)
  created_at INTEGER NOT NULL,             -- 创建时间
  updated_at INTEGER NOT NULL              -- 更新时间
);

-- 索引
CREATE INDEX idx_workspaces_path ON workspaces(path);
CREATE INDEX idx_workspaces_enabled ON workspaces(is_enabled);
CREATE INDEX idx_workspaces_last_scanned ON workspaces(last_scanned_at DESC);
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | TEXT | 主键，由路径哈希生成 |
| path | TEXT | 工作区目录完整路径 |
| project_name | TEXT | 项目名，从配置文件或目录名推断 |
| db_path | TEXT | state.vscdb 的完整路径 |
| last_scanned_at | INTEGER | 最后一次扫描的时间戳 |
| last_modified_at | INTEGER | 工作区目录的最后修改时间 |
| is_enabled | INTEGER | 是否启用扫描，0=禁用，1=启用 |
| created_at | INTEGER | 记录创建时间 |
| updated_at | INTEGER | 记录更新时间 |

---

### 2.2 会话表 (conversations)

存储解析后的会话元数据。

```sql
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,                     -- 会话ID（来自 Trae）
  workspace_id TEXT NOT NULL,              -- 外键：工作区ID
  project_name TEXT,                        -- 冗余：项目名（方便查询）
  workspace_path TEXT,                      -- 冗余：工作区路径
  
  title TEXT,                               -- 会话标题（如存在）
  created_at INTEGER NOT NULL,              -- 创建时间戳
  updated_at INTEGER NOT NULL,              -- 最后更新时间戳
  message_count INTEGER DEFAULT 0,          -- 消息数量
  
  is_favorite INTEGER DEFAULT 0,            -- 收藏标记 (0/1)
  tags TEXT DEFAULT '[]',                   -- JSON 数组格式的标签
  
  raw_key TEXT,                             -- 原始 ItemTable 的 key
  raw_data TEXT,                            -- 原始 JSON（可选保存）
  content_hash TEXT,                        -- 内容哈希（用于去重）
  
  parsed_at INTEGER NOT NULL,               -- 解析时间
  last_synced_at INTEGER,                   -- 最后同步时间
  
  FOREIGN KEY (workspace_id) 
    REFERENCES workspaces(id) 
    ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_conversations_workspace ON conversations(workspace_id);
CREATE INDEX idx_conversations_created ON conversations(created_at DESC);
CREATE INDEX idx_conversations_updated ON conversations(updated_at DESC);
CREATE INDEX idx_conversations_favorite ON conversations(is_favorite);
CREATE INDEX idx_conversations_project ON conversations(project_name);
CREATE INDEX idx_conversations_hash ON conversations(content_hash);
CREATE INDEX idx_conversations_parsed ON conversations(parsed_at DESC);
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | TEXT | 主键，来自 Trae 的会话 ID |
| workspace_id | TEXT | 外键，关联 workspaces.id |
| project_name | TEXT | 冗余字段，项目名，避免关联查询 |
| workspace_path | TEXT | 冗余字段，工作区路径 |
| title | TEXT | 会话标题，可能为空 |
| created_at | INTEGER | 会话创建时间 |
| updated_at | INTEGER | 会话最后更新时间 |
| message_count | INTEGER | 消息数量 |
| is_favorite | INTEGER | 是否收藏，0=否，1=是 |
| tags | TEXT | JSON 数组格式的标签，如 `["react", "frontend"]` |
| raw_key | TEXT | 原始 ItemTable 的 key 值 |
| raw_data | TEXT | 原始 JSON 数据（可选，用于调试） |
| content_hash | TEXT | 内容哈希，用于去重判断 |
| parsed_at | INTEGER | 解析入库时间 |
| last_synced_at | INTEGER | 最后同步（更新）时间 |

---

### 2.3 消息表 (messages)

存储会话中的单条消息。

```sql
CREATE TABLE messages (
  id TEXT PRIMARY KEY,                     -- 消息ID
  conversation_id TEXT NOT NULL,            -- 外键：会话ID
  
  role TEXT NOT NULL,                       -- 角色：user/assistant/system
  content TEXT NOT NULL,                    -- 消息内容
  
  timestamp INTEGER NOT NULL,               -- 时间戳
  idx INTEGER NOT NULL,                     -- 在会话中的顺序索引
  
  metadata TEXT DEFAULT '{}',               -- 元数据（JSON格式）
  
  FOREIGN KEY (conversation_id) 
    REFERENCES conversations(id) 
    ON DELETE CASCADE
);

-- 索引
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_idx ON messages(conversation_id, idx);
CREATE INDEX idx_messages_role ON messages(conversation_id, role);
CREATE INDEX idx_messages_timestamp ON messages(timestamp DESC);
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | TEXT | 主键，消息 ID |
| conversation_id | TEXT | 外键，关联 conversations.id |
| role | TEXT | 角色：`user`(用户)、`assistant`(AI)、`system`(系统) |
| content | TEXT | 消息内容，可能包含 Markdown |
| timestamp | INTEGER | 消息发送时间戳 |
| idx | INTEGER | 在会话中的顺序索引，从 0 开始 |
| metadata | TEXT | JSON 格式的元数据，如工具调用信息等 |

---

### 2.4 FTS5 全文索引表 (conversations_fts)

使用 SQLite FTS5 扩展实现全文搜索。

```sql
-- 创建 FTS5 虚拟表
CREATE VIRTUAL TABLE conversations_fts USING fts5(
  project_name,                              -- 项目名
  title,                                     -- 会话标题
  all_content,                               -- 所有消息内容拼接
  content='conversations',                   -- 关联主表名
  content_rowid='id'                         -- 使用 id 作为 rowid
);
```

**FTS5 说明：**

| 字段 | 说明 | 来源 |
|------|------|------|
| project_name | 项目名 | conversations.project_name |
| title | 会话标题 | conversations.title |
| all_content | 全文内容 | 该会话所有消息的 content 拼接 |

---

### 2.5 FTS5 触发器

自动维护 FTS 索引与主表同步。

```sql
-- 插入触发器
CREATE TRIGGER conversations_ai AFTER INSERT ON conversations BEGIN
  INSERT INTO conversations_fts(rowid, project_name, title, all_content)
  SELECT 
    NEW.id,
    NEW.project_name,
    NEW.title,
    COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.id),
      ''
    );
END;

-- 更新触发器
CREATE TRIGGER conversations_au AFTER UPDATE ON conversations BEGIN
  UPDATE conversations_fts SET
    project_name = NEW.project_name,
    title = NEW.title,
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.id),
      ''
    )
  WHERE rowid = NEW.id;
END;

-- 删除触发器
CREATE TRIGGER conversations_ad AFTER DELETE ON conversations BEGIN
  DELETE FROM conversations_fts WHERE rowid = OLD.id;
END;

-- 消息变更时更新 FTS 索引
CREATE TRIGGER messages_ai AFTER INSERT ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.conversation_id),
      ''
    )
  WHERE rowid = NEW.conversation_id;
END;

CREATE TRIGGER messages_au AFTER UPDATE ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.conversation_id),
      ''
    )
  WHERE rowid = NEW.conversation_id;
END;

CREATE TRIGGER messages_ad AFTER DELETE ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = OLD.conversation_id),
      ''
    )
  WHERE rowid = OLD.conversation_id;
END;
```

---

### 2.6 日志表 (logs)

存储系统操作日志。

```sql
CREATE TABLE logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp INTEGER NOT NULL,               -- 日志时间戳
  level TEXT NOT NULL,                      -- 日志级别：debug/info/warn/error
  module TEXT NOT NULL,                     -- 来源模块
  message TEXT NOT NULL,                    -- 日志消息
  details TEXT,                             -- JSON 格式的详细信息
  created_at INTEGER NOT NULL               -- 记录创建时间
);

-- 索引
CREATE INDEX idx_logs_timestamp ON logs(timestamp DESC);
CREATE INDEX idx_logs_level ON logs(level);
CREATE INDEX idx_logs_module ON logs(module);
CREATE INDEX idx_logs_created ON logs(created_at DESC);
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| timestamp | INTEGER | 日志发生时间戳 |
| level | TEXT | 日志级别：`debug`、`info`、`warn`、`error` |
| module | TEXT | 来源模块名，如 `parser`、`scanner`、`watcher` |
| message | TEXT | 日志消息文本 |
| details | TEXT | JSON 格式的详细信息，用于调试 |
| created_at | INTEGER | 记录入库时间 |

---

### 2.7 备份记录表 (backups)

存储数据库备份记录。

```sql
CREATE TABLE backups (
  id TEXT PRIMARY KEY,                      -- 备份ID
  name TEXT NOT NULL,                       -- 备份名称
  file_path TEXT NOT NULL,                  -- 备份文件路径
  size INTEGER NOT NULL,                    -- 文件大小（字节）
  description TEXT,                         -- 备份描述
  created_at INTEGER NOT NULL               -- 创建时间
);

-- 索引
CREATE INDEX idx_backups_created ON backups(created_at DESC);
CREATE INDEX idx_backups_name ON backups(name);
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | TEXT | 主键，备份 ID |
| name | TEXT | 备份名称，如 `backup-20240426-120000` |
| file_path | TEXT | 备份文件完整路径 |
| size | INTEGER | 文件大小（字节） |
| description | TEXT | 备份描述，如 `手动备份`、`自动备份` |
| created_at | INTEGER | 创建时间戳 |

---

## 三、数据库关系图

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│    workspaces   │         │   conversations  │         │    messages     │
├─────────────────┤         ├──────────────────┤         ├─────────────────┤
│ id (PK)         │◄────────│ workspace_id(FK) │◄────────│ conversation_id │
│ path            │         │ id (PK)          │         │ id (PK)         │
│ project_name    │         │ project_name     │         │ role            │
│ db_path         │         │ title            │         │ content         │
│ is_enabled      │         │ created_at       │         │ timestamp       │
│ created_at      │         │ updated_at       │         │ idx             │
│ updated_at      │         │ is_favorite      │         │ metadata        │
└─────────────────┘         │ tags             │         └─────────────────┘
                            │ content_hash     │
                            │ parsed_at        │
                            └────────┬─────────┘
                                     │
                                     ▼
                            ┌──────────────────┐
                            │ conversations_fts│
                            │  (FTS5 虚拟表)   │
                            ├──────────────────┤
                            │ project_name     │
                            │ title            │
                            │ all_content      │
                            └──────────────────┘
```

---

## 四、常用查询示例

### 4.1 查询会话列表（分页）

```sql
SELECT 
  c.id,
  c.project_name,
  c.title,
  c.created_at,
  c.updated_at,
  c.message_count,
  c.is_favorite,
  c.tags,
  (
    SELECT m.content 
    FROM messages m 
    WHERE m.conversation_id = c.id 
    ORDER BY m.idx ASC 
    LIMIT 1
  ) as preview
FROM conversations c
WHERE 1=1
  -- 可选筛选条件
  AND c.is_favorite = 1
  AND c.project_name LIKE '%my-project%'
  AND json_array_length(c.tags) > 0
ORDER BY c.created_at DESC
LIMIT 20 OFFSET 0;
```

### 4.2 查询会话详情

```sql
-- 会话信息
SELECT * FROM conversations WHERE id = 'conv-1';

-- 消息列表
SELECT * 
FROM messages 
WHERE conversation_id = 'conv-1' 
ORDER BY idx ASC;
```

### 4.3 FTS5 全文搜索

```sql
-- 基本搜索
SELECT 
  c.id,
  c.project_name,
  c.title,
  c.created_at,
  c.message_count,
  snippet(conversations_fts, 2, '<mark>', '</mark>', '...', 100) as snippet,
  rank
FROM conversations c
JOIN conversations_fts fts ON c.id = fts.rowid
WHERE conversations_fts MATCH 'react hooks'
ORDER BY rank
LIMIT 20;

-- 带筛选的搜索
SELECT 
  c.*,
  snippet(conversations_fts, 2, '<mark>', '</mark>', '...', 100) as snippet
FROM conversations c
JOIN conversations_fts fts ON c.id = fts.rowid
WHERE conversations_fts MATCH 'react hooks'
  AND c.is_favorite = 1
  AND c.created_at >= 1714000000000
ORDER BY rank;

-- 指定字段搜索
SELECT * FROM conversations_fts 
WHERE conversations_fts MATCH 'title:react AND all_content:hooks';
```

### 4.4 统计查询

```sql
-- 基本统计
SELECT 
  COUNT(*) as total_conversations,
  SUM(message_count) as total_messages,
  COUNT(DISTINCT workspace_id) as total_workspaces,
  SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END) as favorite_count
FROM conversations;

-- 按项目统计
SELECT 
  project_name,
  COUNT(*) as conversation_count,
  SUM(message_count) as message_count
FROM conversations
GROUP BY project_name
ORDER BY conversation_count DESC;

-- 按日期统计趋势
SELECT 
  date(created_at / 1000, 'unixepoch') as date,
  COUNT(*) as count
FROM conversations
WHERE created_at >= strftime('%s', 'now', '-7 days') * 1000
GROUP BY date
ORDER BY date;
```

### 4.5 去重检查

```sql
-- 检查是否已存在相同内容的会话
SELECT COUNT(*) as count 
FROM conversations 
WHERE content_hash = 'abc123xyz';

-- 查找重复会话
SELECT 
  content_hash,
  COUNT(*) as dup_count,
  GROUP_CONCAT(id, ', ') as ids
FROM conversations
GROUP BY content_hash
HAVING COUNT(*) > 1;
```

---

## 五、数据库迁移

### 5.1 迁移脚本目录

```
backend/src/store/migrations/
├── 001_init.sql          # 初始表结构
├── 002_fts5.sql          # FTS5 全文索引
└── 003_add_indexes.sql   # 补充索引
```

### 5.2 迁移执行

```typescript
async function runMigrations(db: Database): Promise<void> {
  // 获取当前版本
  const versionRow = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'"
  ).get();
  
  if (!versionRow) {
    // 首次运行，执行所有迁移
    await runMigration(db, '001_init.sql');
    await runMigration(db, '002_fts5.sql');
    await runMigration(db, '003_add_indexes.sql');
    
    // 创建版本表
    db.exec(`
      CREATE TABLE schema_version (
        version INTEGER PRIMARY KEY,
        applied_at INTEGER NOT NULL
      );
      INSERT INTO schema_version (version, applied_at) VALUES (3, ${Date.now()});
    `);
  }
}
```

---

## 六、备份与恢复

### 6.1 备份流程

```sql
-- 方式1: 使用 SQLite .backup 命令（推荐）
.backup 'backup-20240426.db'

-- 方式2: 复制数据库文件
-- 确保没有活跃连接时直接复制文件
```

### 6.2 恢复流程

```sql
-- 方式1: 使用 .restore 命令
.restore 'backup-20240426.db'

-- 方式2: 替换数据库文件
-- 停止服务后，用备份文件替换原文件
```

---

## 七、性能优化建议

### 7.1 索引优化

- 确保所有常用查询条件都有对应的索引
- 定期使用 `ANALYZE` 更新统计信息

```sql
ANALYZE;
```

### 7.2 查询优化

- 避免 `SELECT *`，只查询需要的字段
- 使用 `LIMIT` 限制返回行数
- 对于大文本字段（如 content），考虑延迟加载

### 7.3 连接优化

- 使用连接池或单例连接
- 避免频繁打开/关闭数据库
- 长时间操作使用 WAL 模式

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
```

### 7.4 FTS5 优化

- 对于大数据集，考虑增量索引
- 使用 `rank` 排序提高相关性
- 合理设置 `snippet` 参数

---

## 八、安全考虑

### 8.1 SQL 注入防护

所有数据库操作必须使用参数化查询：

```typescript
// 正确：使用参数化
const stmt = db.prepare('SELECT * FROM conversations WHERE id = ?');
const result = stmt.get(conversationId);

// 错误：字符串拼接（SQL 注入风险）
const result = db.exec(`SELECT * FROM conversations WHERE id = '${conversationId}'`);
```

### 8.2 敏感数据

- 本项目不存储敏感数据（密码、token 等）
- 所有数据均来自 Trae 的只读解析
- 备份文件建议加密存储（可选）

---

## 九、TypeScript 类型映射

### 9.1 表对应的 TypeScript 类型

```typescript
interface WorkspaceRecord {
  id: string;
  path: string;
  project_name: string | null;
  db_path: string;
  last_scanned_at: number | null;
  last_modified_at: number | null;
  is_enabled: number;
  created_at: number;
  updated_at: number;
}

interface ConversationRecord {
  id: string;
  workspace_id: string;
  project_name: string | null;
  workspace_path: string | null;
  title: string | null;
  created_at: number;
  updated_at: number;
  message_count: number;
  is_favorite: number;
  tags: string;  // JSON string
  raw_key: string | null;
  raw_data: string | null;
  content_hash: string | null;
  parsed_at: number;
  last_synced_at: number | null;
}

interface MessageRecord {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  idx: number;
  metadata: string;  // JSON string
}

interface LogRecord {
  id: number;
  timestamp: number;
  level: 'debug' | 'info' | 'warn' | 'error';
  module: string;
  message: string;
  details: string | null;
  created_at: number;
}

interface BackupRecord {
  id: string;
  name: string;
  file_path: string;
  size: number;
  description: string | null;
  created_at: number;
}
```

### 9.2 数据库结果转换

```typescript
// 将数据库记录转换为业务对象
function toConversation(record: ConversationRecord): Conversation {
  return {
    ...record,
    is_favorite: record.is_favorite === 1,
    tags: JSON.parse(record.tags || '[]'),
    is_enabled: undefined,
  };
}

function toMessage(record: MessageRecord): Message {
  return {
    ...record,
    metadata: JSON.parse(record.metadata || '{}'),
  };
}
```
