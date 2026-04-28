const Database = require('better-sqlite3');
const path = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/globalStorage/state.vscdb';

try {
    const db = new Database(path, { readonly: true });

    console.log('=== 检查 globalStorage/state.vscdb ===\n');

    // 查看所有表
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log('Tables in database:', JSON.stringify(tables, null, 2));

    // 查看 ItemTable 的结构
    if (tables.some(t => t.name === 'ItemTable')) {
        const schema = db.prepare("PRAGMA table_info(ItemTable)").all();
        console.log('\n=== ItemTable schema ===');
        console.log(JSON.stringify(schema, null, 2));

        // 查看所有key
        const allItems = db.prepare('SELECT key, value FROM ItemTable').all();
        console.log('\n=== Total items in ItemTable:', allItems.length, '===\n');

        // 打印所有key
        console.log('=== All keys ===');
        allItems.forEach((item, index) => {
            console.log(`${index + 1}. ${item.key}`);
        });

        // 查找包含 'icube' 或 'ai-agent' 或 'session' 的key
        console.log('\n\n=== 查找包含 icube, ai-agent 或 session 的key ===');
        const relatedKeys = allItems.filter(item =>
            item.key.toLowerCase().includes('icube') ||
            item.key.toLowerCase().includes('ai-agent') ||
            item.key.toLowerCase().includes('session') ||
            item.key.toLowerCase().includes('chat')
        );

        console.log(`找到 ${relatedKeys.length} 个相关key:`);
        relatedKeys.forEach((item, index) => {
            console.log(`\n--- Key ${index + 1}: ${item.key} ---`);
            try {
                const parsed = JSON.parse(item.value);
                console.log('  Type:', typeof parsed);
                if (Array.isArray(parsed)) {
                    console.log('  Is Array: true, Length:', parsed.length);
                    if (parsed.length > 0) {
                        console.log('  First item keys:', Object.keys(parsed[0]));
                        console.log('  First item sample:', JSON.stringify(parsed[0], null, 2).substring(0, 1500));
                    }
                } else if (typeof parsed === 'object' && parsed !== null) {
                    console.log('  Keys:', Object.keys(parsed));
                    console.log('  Full value:', JSON.stringify(parsed, null, 2).substring(0, 3000));
                }
            } catch (e) {
                console.log('  Not JSON, value preview:', item.value.substring(0, 300));
            }
        });

        // 特别检查 memento/icube-ai-agent-storage
        console.log('\n\n=== 详细检查 memento/icube-ai-agent-storage ===');
        const agentStorage = allItems.find(item => item.key === 'memento/icube-ai-agent-storage');
        if (agentStorage) {
            try {
                const parsed = JSON.parse(agentStorage.value);
                console.log('完整结构:');
                console.log(JSON.stringify(parsed, null, 2));

                // 检查每个session的messages
                if (parsed.list && Array.isArray(parsed.list)) {
                    console.log('\n\n=== 每个session的详细信息 ===');
                    parsed.list.forEach((session, index) => {
                        console.log(`\nSession ${index + 1}:`);
                        console.log('  sessionId:', session.sessionId);
                        console.log('  isCurrent:', session.isCurrent);
                        console.log('  messages:', session.messages ? session.messages.length : 0, '条');
                        if (session.messages && session.messages.length > 0) {
                            console.log('  第一条消息:', JSON.stringify(session.messages[0], null, 2));
                        }
                    });
                }
            } catch (e) {
                console.log('解析失败:', e.message);
            }
        } else {
            console.log('未找到 memento/icube-ai-agent-storage');
        }
    }

    db.close();
} catch (e) {
    console.error('Error:', e.message);
    console.error('Stack:', e.stack);
}
