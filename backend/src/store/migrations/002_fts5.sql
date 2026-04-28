-- 002_fts5.sql - FTS5 全文索引
-- 注意：不使用 content_rowid，因为 conversations.id 是 TEXT 类型，而 content_rowid 要求 INTEGER 类型

-- 创建 FTS5 虚拟表
CREATE VIRTUAL TABLE IF NOT EXISTS conversations_fts USING fts5(
  project_name,
  title,
  all_content
);

-- 插入触发器
-- 使用 SQLite 内部的 rowid 来关联，因为 conversations.id 是 TEXT 类型
CREATE TRIGGER IF NOT EXISTS conversations_ai AFTER INSERT ON conversations BEGIN
  INSERT INTO conversations_fts(rowid, project_name, title, all_content)
  SELECT 
    NEW.rowid,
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
CREATE TRIGGER IF NOT EXISTS conversations_au AFTER UPDATE ON conversations BEGIN
  UPDATE conversations_fts SET
    project_name = NEW.project_name,
    title = NEW.title,
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.id),
      ''
    )
  WHERE rowid = OLD.rowid;
END;

-- 删除触发器
CREATE TRIGGER IF NOT EXISTS conversations_ad AFTER DELETE ON conversations BEGIN
  DELETE FROM conversations_fts WHERE rowid = OLD.rowid;
END;

-- 消息变更时更新 FTS 索引
CREATE TRIGGER IF NOT EXISTS messages_ai AFTER INSERT ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.conversation_id),
      ''
    )
  WHERE rowid = (SELECT rowid FROM conversations WHERE id = NEW.conversation_id);
END;

CREATE TRIGGER IF NOT EXISTS messages_au AFTER UPDATE ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = NEW.conversation_id),
      ''
    )
  WHERE rowid = (SELECT rowid FROM conversations WHERE id = NEW.conversation_id);
END;

CREATE TRIGGER IF NOT EXISTS messages_ad AFTER DELETE ON messages BEGIN
  UPDATE conversations_fts SET
    all_content = COALESCE(
      (SELECT GROUP_CONCAT(content, ' ') 
       FROM messages 
       WHERE conversation_id = OLD.conversation_id),
      ''
    )
  WHERE rowid = (SELECT rowid FROM conversations WHERE id = OLD.conversation_id);
END;
