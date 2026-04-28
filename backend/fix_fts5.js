const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('修复 FTS5 content_rowid 类型不匹配问题');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH);

    console.log('\n1. 检查当前 FTS5 配置...');

    // 检查当前的 FTS5 表定义
    const ftsTable = db.prepare("SELECT sql FROM sqlite_master WHERE name = 'conversations_fts' AND type = 'table'").get();
    if (ftsTable) {
        console.log('\n当前 FTS5 表定义:');
        console.log(ftsTable.sql);
    }

    // 检查触发器
    console.log('\n\n2. 删除现有的触发器...');

    const triggers = [
        'conversations_ai',
        'conversations_au',
        'conversations_ad',
        'messages_ai',
        'messages_au',
        'messages_ad'
    ];

    for (const trigger of triggers) {
        try {
            db.exec(`DROP TRIGGER IF EXISTS ${trigger}`);
            console.log(`   ✅ 已删除触发器: ${trigger}`);
        } catch (e) {
            console.log(`   ⚠️ 删除触发器失败: ${trigger} - ${e.message}`);
        }
    }

    // 删除 FTS5 表
    console.log('\n\n3. 删除 FTS5 虚拟表...');
    try {
        db.exec(`DROP TABLE IF EXISTS conversations_fts`);
        console.log('   ✅ 已删除 FTS5 虚拟表');
    } catch (e) {
        console.log(`   ⚠️ 删除 FTS5 表失败: ${e.message}`);
    }

    // 重新创建 FTS5 表（不使用 content_rowid）
    console.log('\n\n4. 重新创建 FTS5 虚拟表...');
    try {
        // 不使用 content 和 content_rowid 选项，因为我们的 id 是 TEXT 类型
        db.exec(`
            CREATE VIRTUAL TABLE IF NOT EXISTS conversations_fts USING fts5(
                project_name,
                title,
                all_content
            );
        `);
        console.log('   ✅ 已创建 FTS5 虚拟表');
    } catch (e) {
        console.log(`   ❌ 创建 FTS5 表失败: ${e.message}`);
        throw e;
    }

    // 重新创建触发器
    console.log('\n\n5. 重新创建触发器...');

    try {
        // 插入触发器
        db.exec(`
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
        `);
        console.log('   ✅ 已创建触发器: conversations_ai');

        // 更新触发器
        db.exec(`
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
        `);
        console.log('   ✅ 已创建触发器: conversations_au');

        // 删除触发器
        db.exec(`
            CREATE TRIGGER IF NOT EXISTS conversations_ad AFTER DELETE ON conversations BEGIN
                DELETE FROM conversations_fts WHERE rowid = OLD.rowid;
            END;
        `);
        console.log('   ✅ 已创建触发器: conversations_ad');

        // 消息插入触发器
        db.exec(`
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
        `);
        console.log('   ✅ 已创建触发器: messages_ai');

        // 消息更新触发器
        db.exec(`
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
        `);
        console.log('   ✅ 已创建触发器: messages_au');

        // 消息删除触发器
        db.exec(`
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
        `);
        console.log('   ✅ 已创建触发器: messages_ad');

    } catch (e) {
        console.log(`   ❌ 创建触发器失败: ${e.message}`);
        throw e;
    }

    // 测试插入
    console.log('\n\n6. 测试插入...');

    try {
        const now = Date.now();

        // 获取一个已存在的 workspace_id
        const workspace = db.prepare("SELECT id FROM workspaces LIMIT 1").get();
        if (!workspace) {
            console.log('   ⚠️ workspaces 表中没有数据，跳过测试');
        } else {
            const testConvId = 'test-conv-fix-' + now;

            // 测试插入
            const insertStmt = db.prepare(`
                INSERT INTO conversations (
                    id, workspace_id, project_name, workspace_path, title,
                    created_at, updated_at, message_count, is_favorite, tags,
                    raw_key, raw_data, content_hash, parsed_at, last_synced_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)
            `);

            insertStmt.run(
                testConvId,
                workspace.id,
                'Test Project',
                '/test/path',
                'Test Conversation',
                now,
                now,
                5,
                'test/key',
                '{"test": "data"}',
                'hash123',
                now,
                now
            );

            console.log('   ✅ 插入成功！');

            // 验证
            const inserted = db.prepare('SELECT * FROM conversations WHERE id = ?').get(testConvId);
            console.log('\n   插入的数据:');
            console.log(`      id: ${inserted.id}`);
            console.log(`      workspace_id: ${inserted.workspace_id}`);
            console.log(`      title: ${inserted.title}`);
            console.log(`      created_at: ${inserted.created_at}`);

            // 清理测试数据
            db.prepare('DELETE FROM conversations WHERE id = ?').run(testConvId);
            console.log('\n   ✅ 已清理测试数据');
        }

    } catch (e) {
        console.log(`   ❌ 测试插入失败: ${e.message}`);
        throw e;
    }

    db.close();

    console.log('\n\n========================================');
    console.log('修复完成！');
    console.log('========================================');
    console.log('\n主要修改:');
    console.log('1. 移除了 FTS5 表的 content_rowid 配置');
    console.log('2. 改用 SQLite 内部的 rowid 来关联 FTS5 表');
    console.log('3. 更新了所有触发器使用 rowid 而不是 id');
    console.log('\n现在可以重新扫描工作区了！');

} catch (e) {
    console.error(`\n❌ 修复失败: ${e.message}`);
    console.error(e.stack);
}

console.log('\n');
