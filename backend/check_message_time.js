const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('检查消息表中的时间数据');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH, { readonly: true });

    // 检查 messages 表的结构
    console.log('\n1. messages 表结构:');
    const tableInfo = db.prepare("PRAGMA table_info(messages)").all();
    tableInfo.forEach(col => {
        console.log(`   ${col.cid}: ${col.name} (${col.type})`);
    });

    // 检查一个有消息的会话
    console.log('\n\n2. 检查有消息的会话:');
    const convWithMessages = db.prepare(`
        SELECT c.id, c.title, c.created_at, c.updated_at, c.message_count, c.raw_key
        FROM conversations c
        WHERE c.message_count > 0
        LIMIT 3
    `).all();

    if (convWithMessages.length === 0) {
        console.log('   没有有消息的会话');
    } else {
        for (const conv of convWithMessages) {
            console.log(`\n   会话 ID: ${conv.id}`);
            console.log(`      标题: ${conv.title}`);
            console.log(`      created_at: ${conv.created_at} (${new Date(conv.created_at).toLocaleString()})`);
            console.log(`      updated_at: ${conv.updated_at} (${new Date(conv.updated_at).toLocaleString()})`);
            console.log(`      消息数: ${conv.message_count}`);
            console.log(`      raw_key: ${conv.raw_key}`);

            // 检查该会话的消息
            const messages = db.prepare(`
                SELECT id, role, content, timestamp, idx, metadata
                FROM messages
                WHERE conversation_id = ?
                ORDER BY idx ASC
                LIMIT 5
            `).all(conv.id);

            console.log(`\n      消息详情 (前5条):`);
            messages.forEach((msg, i) => {
                console.log(`\n        消息 ${i + 1}:`);
                console.log(`          role: ${msg.role}`);
                console.log(`          timestamp: ${msg.timestamp} (${new Date(msg.timestamp).toLocaleString()})`);
                console.log(`          idx: ${msg.idx}`);
                console.log(`          content 长度: ${msg.content?.length || 0}`);
            });

            // 获取第一条和最后一条消息的时间戳
            if (messages.length > 0) {
                const firstMsg = db.prepare(`
                    SELECT timestamp FROM messages WHERE conversation_id = ? ORDER BY idx ASC LIMIT 1
                `).get(conv.id);

                const lastMsg = db.prepare(`
                    SELECT timestamp FROM messages WHERE conversation_id = ? ORDER BY idx DESC LIMIT 1
                `).get(conv.id);

                console.log(`\n      时间分析:`);
                console.log(`        第一条消息时间: ${firstMsg.timestamp} (${new Date(firstMsg.timestamp).toLocaleString()})`);
                console.log(`        最后一条消息时间: ${lastMsg.timestamp} (${new Date(lastMsg.timestamp).toLocaleString()})`);
                console.log(`        会话 created_at: ${conv.created_at} (${new Date(conv.created_at).toLocaleString()})`);
                console.log(`        会话 updated_at: ${conv.updated_at} (${new Date(conv.updated_at).toLocaleString()})`);

                if (firstMsg.timestamp !== conv.created_at) {
                    console.log(`        ❌ 时间不匹配: 会话时间不是从消息中提取的`);
                }
            }
        }
    }

    // 检查 metadata 字段
    console.log('\n\n3. 检查消息的 metadata 字段:');
    const msgWithMetadata = db.prepare(`
        SELECT m.id, m.conversation_id, m.metadata, m.timestamp
        FROM messages m
        WHERE m.metadata IS NOT NULL AND m.metadata != '{}'
        LIMIT 3
    `).all();

    if (msgWithMetadata.length > 0) {
        msgWithMetadata.forEach((msg, i) => {
            console.log(`\n   消息 ${i + 1}:`);
            console.log(`      ID: ${msg.id}`);
            console.log(`      timestamp: ${msg.timestamp} (${new Date(msg.timestamp).toLocaleString()})`);
            try {
                const metadata = JSON.parse(msg.metadata);
                console.log(`      metadata 字段: ${JSON.stringify(Object.keys(metadata))}`);
                console.log(`      metadata 值: ${JSON.stringify(metadata)}`);
            } catch (e) {
                console.log(`      metadata: ${msg.metadata}`);
            }
        });
    } else {
        console.log('   没有有意义的 metadata');
    }

    db.close();

} catch (e) {
    console.error(`❌ 错误: ${e.message}`);
}

console.log('\n');
