const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('详细测试 saveConversation 数据类型问题');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH);

    const testConv = {
        conversationId: 'test-conv-123',
        workspaceId: 'test-ws-123',
        projectName: 'Test Project',
        workspacePath: '/test/path',
        title: 'Test Conversation',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messageCount: 5,
        rawKey: 'test/key',
        rawData: '{"test": "data"}',
        contentHash: 'abc123def456'
    };

    const now = Date.now();

    // 测试1: 逐个字段测试类型
    console.log('\n\n========================================');
    console.log('测试1: 逐个字段测试类型');
    console.log('========================================');

    // 检查表中各字段的实际类型
    console.log('\n各字段类型及测试值:');
    console.log(`1. id (TEXT): "${testConv.conversationId}" (类型: ${typeof testConv.conversationId})`);
    console.log(`2. workspace_id (TEXT): "${testConv.workspaceId}" (类型: ${typeof testConv.workspaceId})`);
    console.log(`3. project_name (TEXT): "${testConv.projectName}" (类型: ${typeof testConv.projectName})`);
    console.log(`4. workspace_path (TEXT): "${testConv.workspacePath}" (类型: ${typeof testConv.workspacePath})`);
    console.log(`5. title (TEXT): "${testConv.title}" (类型: ${typeof testConv.title})`);
    console.log(`6. created_at (INTEGER): ${testConv.createdAt} (类型: ${typeof testConv.createdAt})`);
    console.log(`7. updated_at (INTEGER): ${testConv.updatedAt} (类型: ${typeof testConv.updatedAt})`);
    console.log(`8. message_count (INTEGER): ${testConv.messageCount} (类型: ${typeof testConv.messageCount})`);
    console.log(`9. is_favorite (INTEGER): 0 (硬编码)`);
    console.log(`10. tags (TEXT): '[]' (硬编码)`);
    console.log(`11. raw_key (TEXT): "${testConv.rawKey}" (类型: ${typeof testConv.rawKey})`);
    console.log(`12. raw_data (TEXT): "${testConv.rawData}" (类型: ${typeof testConv.rawData})`);
    console.log(`13. content_hash (TEXT): "${testConv.contentHash}" (类型: ${typeof testConv.contentHash})`);
    console.log(`14. parsed_at (INTEGER): ${now} (类型: ${typeof now})`);
    console.log(`15. last_synced_at (INTEGER): ${now} (类型: ${typeof now})`);

    // 测试2: 简化的INSERT，逐步添加字段
    console.log('\n\n========================================');
    console.log('测试2: 简化INSERT测试');
    console.log('========================================');

    // 测试最小的INSERT（只有NOT NULL字段）
    console.log('\n测试2a: 只有NOT NULL字段');
    try {
        const stmt = db.prepare(`
            INSERT INTO conversations (
                id, workspace_id, created_at, updated_at, parsed_at
            ) VALUES (?, ?, ?, ?, ?)
        `);
        stmt.run(
            'test-minimal-1',
            'test-ws',
            now,
            now,
            now
        );
        console.log('✅ 成功');
        db.prepare('DELETE FROM conversations WHERE id = ?').run('test-minimal-1');
    } catch (e) {
        console.log(`❌ 失败: ${e.message}`);
    }

    // 测试3: 带可选字段的INSERT
    console.log('\n测试2b: 带可选TEXT字段');
    try {
        const stmt = db.prepare(`
            INSERT INTO conversations (
                id, workspace_id, project_name, workspace_path, title,
                created_at, updated_at, message_count,
                raw_key, raw_data, content_hash,
                parsed_at, last_synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        stmt.run(
            'test-full-1',
            'test-ws',
            testConv.projectName,
            testConv.workspacePath,
            testConv.title,
            testConv.createdAt,
            testConv.updatedAt,
            testConv.messageCount,
            testConv.rawKey,
            testConv.rawData,
            testConv.contentHash,
            now,
            now
        );
        console.log('✅ 成功');

        // 验证
        const inserted = db.prepare('SELECT * FROM conversations WHERE id = ?').get('test-full-1');
        console.log('\n插入的数据:');
        Object.entries(inserted).forEach(([key, value]) => {
            console.log(`   ${key}: ${value} (类型: ${typeof value})`);
        });

        db.prepare('DELETE FROM conversations WHERE id = ?').run('test-full-1');
    } catch (e) {
        console.log(`❌ 失败: ${e.message}`);
    }

    // 测试4: 原始代码中的INSERT语句
    console.log('\n\n========================================');
    console.log('测试3: 原始代码中的INSERT语句');
    console.log('========================================');

    console.log('\n原始INSERT语句:');
    console.log(`INSERT INTO conversations (
  id, workspace_id, project_name, workspace_path, title,
  created_at, updated_at, message_count, is_favorite, tags,
  raw_key, raw_data, content_hash, parsed_at, last_synced_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)`);

    console.log('\nVALUES中的?数量: 11个');
    console.log('原始代码传递的参数数量: 8个');
    console.log('应该传递的参数数量: 11个');

    console.log('\n参数对应关系:');
    console.log('?  1 → id (conversationId)');
    console.log('?  2 → workspace_id (workspaceId)');
    console.log('?  3 → project_name (projectName)');
    console.log('?  4 → workspace_path (workspacePath)');
    console.log('?  5 → title (title)');
    console.log('?  6 → created_at (createdAt)');
    console.log('?  7 → updated_at (updatedAt)');
    console.log('?  8 → message_count (messageCount)');
    console.log('   9 → is_favorite (硬编码 0)');
    console.log('   10 → tags (硬编码 "[]")');
    console.log('?  9 → raw_key (rawKey) ❌ 原始代码没有传这个');
    console.log('? 10 → raw_data (rawData) ❌ 原始代码没有传这个');
    console.log('? 11 → content_hash (contentHash) ❌ 原始代码没有传这个');
    console.log('? 12 → parsed_at (now) ❌ 原始代码没有传这个');
    console.log('? 13 → last_synced_at (now) ❌ 原始代码没有传这个');

    // 测试修复后的INSERT
    console.log('\n\n========================================');
    console.log('测试4: 修复后的INSERT语句');
    console.log('========================================');

    try {
        const insertStmt = db.prepare(`
            INSERT INTO conversations (
              id, workspace_id, project_name, workspace_path, title,
              created_at, updated_at, message_count, is_favorite, tags,
              raw_key, raw_data, content_hash, parsed_at, last_synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)
        `);

        // 修复后的参数（11个）
        insertStmt.run(
            testConv.conversationId,   // ? 1: id
            testConv.workspaceId,      // ? 2: workspace_id
            testConv.projectName,      // ? 3: project_name
            testConv.workspacePath,    // ? 4: workspace_path
            testConv.title,            // ? 5: title
            testConv.createdAt,        // ? 6: created_at
            testConv.updatedAt,        // ? 7: updated_at
            testConv.messageCount,     // ? 8: message_count
            testConv.rawKey,           // ? 9: raw_key
            testConv.rawData,          // ?10: raw_data
            testConv.contentHash,      // ?11: content_hash
            now,                       // ?12: parsed_at
            now                        // ?13: last_synced_at
        );

        console.log('✅ 修复后的INSERT成功');

        // 验证
        const inserted = db.prepare('SELECT * FROM conversations WHERE id = ?').get(testConv.conversationId);
        console.log('\n插入的数据:');
        console.log(JSON.stringify(inserted, null, 2));

        // 清理
        db.prepare('DELETE FROM conversations WHERE id = ?').run(testConv.conversationId);
        console.log('\n✅ 已清理测试数据');

    } catch (e) {
        console.log(`❌ 失败: ${e.message}`);
        console.log(`   错误代码: ${e.code}`);
    }

    db.close();

} catch (e) {
    console.error(`❌ 错误: ${e.message}`);
}

console.log('\n');
