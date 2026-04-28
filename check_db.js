const Database = require('better-sqlite3');
const path = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/workspaceStorage/f2b59dd71a6812488c8b4422770b36c1/state.vscdb';

try {
    const db = new Database(path, { readonly: true });

    // 查看所有表
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log('Tables in database:', JSON.stringify(tables, null, 2));

    // 查看 ItemTable 的结构
    if (tables.some(t => t.name === 'ItemTable')) {
        const schema = db.prepare("PRAGMA table_info(ItemTable)").all();
        console.log('\n=== ItemTable schema ===');
        console.log(JSON.stringify(schema, null, 2));

        // 查看所有数据
        const allItems = db.prepare('SELECT key, value FROM ItemTable').all();
        console.log('\n=== Total items in ItemTable:', allItems.length, '===\n');

        // 打印所有key
        console.log('=== All keys ===');
        allItems.forEach((item, index) => {
            console.log(`${index + 1}. ${item.key}`);
        });

        // 详细查看每个value的结构
        console.log('\n=== Detailed analysis of each item ===\n');
        allItems.forEach((item, index) => {
            console.log(`\n--- Item ${index + 1}: ${item.key} ---`);
            try {
                const parsed = JSON.parse(item.value);
                console.log('Type:', typeof parsed);
                if (Array.isArray(parsed)) {
                    console.log('Is Array: true, Length:', parsed.length);
                    if (parsed.length > 0) {
                        console.log('First item keys:', Object.keys(parsed[0]));
                        console.log('First item sample:', JSON.stringify(parsed[0], null, 2).substring(0, 1000));
                    }
                } else if (typeof parsed === 'object' && parsed !== null) {
                    console.log('Keys:', Object.keys(parsed));
                    console.log('Full value:', JSON.stringify(parsed, null, 2));
                }
            } catch (e) {
                console.log('Not JSON, value preview:', item.value.substring(0, 200));
            }
        });
    }

    db.close();
} catch (e) {
    console.error('Error:', e.message);
    console.error('Stack:', e.stack);
}
