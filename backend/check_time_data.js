const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('检查数据库中的时间数据');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH, { readonly: true });

    // 检查 conversations 表的结构
    console.log('\n1. conversations 表结构:');
    const tableInfo = db.prepare("PRAGMA table_info(conversations)").all();
    tableInfo.forEach(col => {
        console.log(`   ${col.cid}: ${col.name} (${col.type})`);
    });

    // 检查 conversations 表中的数据
    console.log('\n\n2. conversations 表中的数据 (前10条):');
    const convs = db.prepare(`
        SELECT 
            id, 
            title, 
            created_at, 
            updated_at, 
            parsed_at,
            last_synced_at,
            message_count
        FROM conversations
        LIMIT 10
    `).all();

    if (convs.length === 0) {
        console.log('   没有数据');
    } else {
        convs.forEach((conv, i) => {
            console.log(`\n   会话 ${i + 1}:`);
            console.log(`      ID: ${conv.id}`);
            console.log(`      标题: ${conv.title || '无标题'}`);
            console.log(`      created_at: ${conv.created_at} (${new Date(conv.created_at).toLocaleString()})`);
            console.log(`      updated_at: ${conv.updated_at} (${new Date(conv.updated_at).toLocaleString()})`);
            console.log(`      parsed_at: ${conv.parsed_at} (${new Date(conv.parsed_at).toLocaleString()})`);
            console.log(`      last_synced_at: ${conv.last_synced_at} (${new Date(conv.last_synced_at).toLocaleString()})`);
            console.log(`      消息数: ${conv.message_count}`);
        });
    }

    // 检查时间是否都相同
    if (convs.length > 0) {
        console.log('\n\n3. 时间分析:');

        const createdAts = convs.map(c => c.created_at);
        const updatedAts = convs.map(c => c.updated_at);
        const parsedAts = convs.map(c => c.parsed_at);

        const allCreatedSame = createdAts.every(t => t === createdAts[0]);
        const allUpdatedSame = updatedAts.every(t => t === updatedAts[0]);
        const allParsedSame = parsedAts.every(t => t === parsedAts[0]);

        console.log(`   所有 created_at 相同: ${allCreatedSame ? '是 (问题!)' : '否'}`);
        console.log(`   所有 updated_at 相同: ${allUpdatedSame ? '是 (问题!)' : '否'}`);
        console.log(`   所有 parsed_at 相同: ${allParsedSame ? '是' : '否'}`);

        if (allCreatedSame && createdAts[0] === parsedAts[0]) {
            console.log('\n   ❌ 问题确认: created_at 和 updated_at 与 parsed_at 相同');
            console.log('   这意味着时间是在解析时设置的，而不是从原始数据中提取的');
        }
    }

    // 检查 raw_data 看看是否有原始时间信息
    console.log('\n\n4. 检查 raw_data 中的原始时间信息:');
    const convWithRaw = db.prepare(`
        SELECT id, raw_key, raw_data
        FROM conversations
        WHERE raw_data IS NOT NULL
        LIMIT 5
    `).all();

    if (convWithRaw.length > 0) {
        convWithRaw.forEach((conv, i) => {
            console.log(`\n   会话 ${i + 1}:`);
            console.log(`      raw_key: ${conv.raw_key}`);
            try {
                const rawData = JSON.parse(conv.raw_data);
                console.log(`      raw_data 字段: ${JSON.stringify(Object.keys(rawData))}`);

                // 检查是否有时间字段
                const timeFields = ['createdAt', 'updatedAt', 'created_at', 'updated_at', 'timestamp', 'time', 'createTime', 'updateTime'];
                const foundTimeFields = timeFields.filter(f => rawData[f] !== undefined);

                if (foundTimeFields.length > 0) {
                    console.log(`      找到的时间字段: ${foundTimeFields.join(', ')}`);
                    foundTimeFields.forEach(f => {
                        console.log(`        ${f}: ${rawData[f]} (${new Date(rawData[f]).toLocaleString()})`);
                    });
                } else {
                    console.log(`      raw_data 中没有时间字段`);
                }
            } catch (e) {
                console.log(`      raw_data 解析失败: ${e.message}`);
            }
        });
    }

    db.close();

} catch (e) {
    console.error(`❌ 错误: ${e.message}`);
}

console.log('\n');
