const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('测试 saveConversation 参数问题');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH);

    // 检查 conversations 表结构
    const tableInfo = db.prepare("PRAGMA table_info(conversations)").all();
    console.log('\nconversations 表结构:');
    tableInfo.forEach(col => {
        console.log(`   ${col.cid}: ${col.name} (${col.type}) ${col.notnull ? 'NOT NULL' : ''} ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
    });

    // 尝试插入一个测试数据，模拟当前的参数传递
    console.log('\n\n========================================');
    console.log('模拟当前的 saveConversation 插入');
    console.log('========================================');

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

    // 查看当前的 INSERT 语句
    console.log('\n当前 INSERT 语句:');
    console.log(`INSERT INTO conversations (
  id, workspace_id, project_name, workspace_path, title,
  created_at, updated_at, message_count, is_favorite, tags,
  raw_key, raw_data, content_hash, parsed_at, last_synced_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)`);

    console.log('\n当前传递的参数 (8个):');
    console.log(`1. conversationId: ${testConv.conversationId}`);
    console.log(`2. workspaceId: ${testConv.workspaceId}`);
    console.log(`3. projectName: ${testConv.projectName}`);
    console.log(`4. workspacePath: ${testConv.workspacePath}`);
    console.log(`5. title: ${testConv.title}`);
    console.log(`6. createdAt: ${testConv.createdAt}`);
    console.log(`7. updatedAt: ${testConv.updatedAt}`);
    console.log(`8. messageCount: ${testConv.messageCount}`);

    console.log('\n缺少的参数 (5个):');
    console.log(`9. rawKey: ${testConv.rawKey}`);
    console.log(`10. rawData: ${testConv.rawData}`);
    console.log(`11. contentHash: ${testConv.contentHash}`);
    console.log(`12. parsed_at: ${now}`);
    console.log(`13. last_synced_at: ${now}`);

    console.log('\n\n========================================');
    console.log('测试插入 (应该失败)');
    console.log('========================================');

    try {
        // 模拟当前错误的参数传递
        const insertStmt = db.prepare(`
            INSERT INTO conversations (
              id, workspace_id, project_name, workspace_path, title,
              created_at, updated_at, message_count, is_favorite, tags,
              raw_key, raw_data, content_hash, parsed_at, last_synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)
        `);

        // 错误的参数数量 (8个参数，但需要11个)
        insertStmt.run(
            testConv.conversationId,
            testConv.workspaceId,
            testConv.projectName,
            testConv.workspacePath,
            testConv.title,
            testConv.createdAt,
            testConv.updatedAt,
            testConv.messageCount
            // 缺少: rawKey, rawData, contentHash, now, now
        );

        console.log('✅ 插入成功 (意外)');

    } catch (e) {
        console.log(`❌ 插入失败: ${e.message}`);
        console.log(`   这证实了参数数量不匹配的问题`);
    }

    console.log('\n\n========================================');
    console.log('测试正确的插入');
    console.log('========================================');

    try {
        // 正确的参数传递
        const insertStmt = db.prepare(`
            INSERT INTO conversations (
              id, workspace_id, project_name, workspace_path, title,
              created_at, updated_at, message_count, is_favorite, tags,
              raw_key, raw_data, content_hash, parsed_at, last_synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, ?, ?, ?)
        `);

        // 正确的参数数量 (11个参数)
        insertStmt.run(
            testConv.conversationId,
            testConv.workspaceId,
            testConv.projectName,
            testConv.workspacePath,
            testConv.title,
            testConv.createdAt,
            testConv.updatedAt,
            testConv.messageCount,
            testConv.rawKey,      // 第9个参数: raw_key
            testConv.rawData,     // 第10个参数: raw_data
            testConv.contentHash, // 第11个参数: content_hash
            now,                  // 第12个参数: parsed_at
            now                   // 第13个参数: last_synced_at
        );

        console.log('✅ 插入成功');

        // 验证数据
        const inserted = db.prepare('SELECT * FROM conversations WHERE id = ?').get(testConv.conversationId);
        console.log('\n插入的数据:');
        console.log(JSON.stringify(inserted, null, 2));

        // 清理测试数据
        db.prepare('DELETE FROM conversations WHERE id = ?').run(testConv.conversationId);
        console.log('\n✅ 已清理测试数据');

    } catch (e) {
        console.log(`❌ 插入失败: ${e.message}`);
    }

    db.close();

} catch (e) {
    console.error(`❌ 错误: ${e.message}`);
}

console.log('\n');
