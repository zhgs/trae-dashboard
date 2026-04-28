-- 001_init.sql - 初始表结构

-- 工作区表
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  project_name TEXT,
  db_path TEXT NOT NULL,
  last_scanned_at INTEGER,
  last_modified_at INTEGER,
  is_enabled INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workspaces_path ON workspaces(path);
CREATE INDEX IF NOT EXISTS idx_workspaces_enabled ON workspaces(is_enabled);
CREATE INDEX IF NOT EXISTS idx_workspaces_last_scanned ON workspaces(last_scanned_at DESC);

-- 会话表
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  project_name TEXT,
  workspace_path TEXT,
  title TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  message_count INTEGER DEFAULT 0,
  is_favorite INTEGER DEFAULT 0,
  tags TEXT DEFAULT '[]',
  raw_key TEXT,
  raw_data TEXT,
  content_hash TEXT,
  parsed_at INTEGER NOT NULL,
  last_synced_at INTEGER,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversations_workspace ON conversations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created ON conversations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_favorite ON conversations(is_favorite);
CREATE INDEX IF NOT EXISTS idx_conversations_project ON conversations(project_name);
CREATE INDEX IF NOT EXISTS idx_conversations_hash ON conversations(content_hash);
CREATE INDEX IF NOT EXISTS idx_conversations_parsed ON conversations(parsed_at DESC);

-- 消息表
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  idx INTEGER NOT NULL,
  metadata TEXT DEFAULT '{}',
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_idx ON messages(conversation_id, idx);
CREATE INDEX IF NOT EXISTS idx_messages_role ON messages(conversation_id, role);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp DESC);

-- 备份记录表
CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  size INTEGER NOT NULL,
  description TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_backups_created ON backups(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_backups_name ON backups(name);

-- 版本表
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);
