const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('检查数据库表结构和约束');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH);

    // 检查表是否存在
    console.log('\n1. 检查表是否存在:');
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
    tables.forEach(t => console.log(`   ✅ ${t.name}`));

    // 检查 conversations 表的详细结构
    console.log('\n\n2. conversations 表详细结构:');
    const convInfo = db.prepare("PRAGMA table_info(conversations)").all();
    convInfo.forEach(col => {
        console.log(`   ${col.cid}: ${col.name}`);
        console.log(`      类型: ${col.type}`);
        console.log(`      NOT NULL: ${col.notnull ? '是' : '否'}`);
        console.log(`      默认值: ${col.dflt_value || '无'}`);
        console.log(`      主键: ${col.pk ? '是' : '否'}`);
    });

    // 检查外键约束
    console.log('\n\n3. 外键约束:');
    const fkInfo = db.prepare("PRAGMA foreign_key_list(conversations)").all();
    if (fkInfo.length === 0) {
        console.log('   无外键约束');
    } else {
        fkInfo.forEach(fk => {
            console.log(`   外键: ${fk.from} → ${fk.table}.${fk.to}`);
            console.log(`      更新规则: ${fk.on_update}`);
            console.log(`      删除规则: ${fk.on_delete}`);
        });
    }

    // 检查 workspaces 表
    console.log('\n\n4. workspaces 表结构:');
    const wsInfo = db.prepare("PRAGMA table_info(workspaces)").all();
    wsInfo.forEach(col => {
        console.log(`   ${col.cid}: ${col.name} (${col.type})`);
    });

    // 检查 workspaces 表中的数据
    console.log('\n\n5. workspaces 表中的数据:');
    const workspaces = db.prepare("SELECT * FROM workspaces LIMIT 5").all();
    if (workspaces.length === 0) {
        console.log('   无数据');
    } else {
        workspaces.forEach(ws => {
            console.log(`   ID: ${ws.id}`);
            console.log(`      路径: ${ws.path}`);
            console.log(`      项目名: ${ws.project_name}`);
        });
    }

    // 检查是否启用了外键
    console.log('\n\n6. 外键检查状态:');
    const fkStatus = db.prepare("PRAGMA foreign_keys").get();
    console.log(`   外键检查: ${fkStatus.foreign_keys ? '启用' : '禁用'}`);

    // 测试不检查外键的情况下插入
    console.log('\n\n========================================');
    console.log('测试禁用外键检查后的插入');
    console.log('========================================');

    try {
        // 禁用外键检查
        db.exec("PRAGMA foreign_keys = OFF");
        console.log('\n已禁用外键检查');

        const now = Date.now();

        // 尝试插入
        const stmt = db.prepare(`
            INSERT INTO conversations (
                id, workspace_id, created_at, updated_at, parsed_at
            ) VALUES (?, ?, ?, ?, ?)
        `);

        // 使用一个已存在的 workspace_id
        if (workspaces.length > 0) {
            const testWsId = workspaces[0].id;
            console.log(`\n使用已存在的 workspace_id: ${testWsId}`);

            stmt.run(
                'test-conv-foreign-key',
                testWsId,
                now,
                now,
                now
            );
            console.log('✅ 插入成功！');

            // 验证
            const inserted = db.prepare('SELECT * FROM conversations WHERE id = ?').get('test-conv-foreign-key');
            console.log('\n插入的数据:');
            console.log(JSON.stringify(inserted, null, 2));

            // 清理
            db.prepare('DELETE FROM conversations WHERE id = ?').run('test-conv-foreign-key');
            console.log('\n✅ 已清理测试数据');

        } else {
            console.log('\n❌ workspaces 表中没有数据，无法测试');
        }

        // 重新启用外键检查
        db.exec("PRAGMA foreign_keys = ON");
        console.log('\n已重新启用外键检查');

    } catch (e) {
        console.log(`❌ 失败: ${e.message}`);
    }

    // 检查是否有触发器
    console.log('\n\n========================================');
    console.log('检查触发器');
    console.log('========================================');

    const triggers = db.prepare("SELECT name FROM sqlite_master WHERE type='trigger'").all();
    if (triggers.length === 0) {
        console.log('\n无触发器');
    } else {
        triggers.forEach(t => {
            console.log(`\n触发器: ${t.name}`);
            const triggerInfo = db.prepare(`SELECT sql FROM sqlite_master WHERE name = ?`).get(t.name);
            console.log(`   SQL: ${triggerInfo.sql}`);
        });
    }

    // 检查索引
    console.log('\n\n========================================');
    console.log('检查索引');
    console.log('========================================');

    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'").all();
    if (indexes.length === 0) {
        console.log('\n无自定义索引');
    } else {
        indexes.forEach(idx => {
            console.log(`\n索引: ${idx.name}`);
            const idxInfo = db.prepare(`SELECT sql FROM sqlite_master WHERE name = ?`).get(idx.name);
            console.log(`   SQL: ${idxInfo.sql}`);
        });
    }

    db.close();

} catch (e) {
    console.error(`❌ 错误: ${e.message}`);
}

console.log('\n');
