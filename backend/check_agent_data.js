const Database = require('better-sqlite3');
const globalPath = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/globalStorage/state.vscdb';
const workspacePath = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/workspaceStorage/f2b59dd71a6812488c8b4422770b36c1/state.vscdb';

function checkDatabase(dbPath, name) {
    console.log(`\n\n========== 检查 ${name} ==========\n`);

    try {
        const db = new Database(dbPath, { readonly: true });

        // 查找包含 'localAgentData' 或 'localModelData' 的key
        const allItems = db.prepare('SELECT key, value FROM ItemTable').all();

        console.log(`Total items: ${allItems.length}`);

        // 查找 localAgentData 相关的key
        const agentDataKeys = allItems.filter(item =>
            item.key.includes('localAgentData') ||
            item.key.includes('localModelData')
        );

        console.log(`\n找到 ${agentDataKeys.length} 个 localAgentData/localModelData 相关的key:`);
        agentDataKeys.forEach((item, index) => {
            console.log(`\n--- Key ${index + 1}: ${item.key} ---`);
            try {
                const parsed = JSON.parse(item.value);
                console.log('  Type:', typeof parsed);
                if (Array.isArray(parsed)) {
                    console.log('  Is Array: true, Length:', parsed.length);
                    if (parsed.length > 0) {
                        console.log('  First item keys:', Object.keys(parsed[0]));
                        console.log('  First item sample:', JSON.stringify(parsed[0], null, 2).substring(0, 2000));
                    }
                } else if (typeof parsed === 'object' && parsed !== null) {
                    console.log('  Keys:', Object.keys(parsed));
                    console.log('  Full value:', JSON.stringify(parsed, null, 2).substring(0, 3000));
                }
            } catch (e) {
                console.log('  Not JSON, value preview:', item.value.substring(0, 300));
            }
        });

        // 查找包含 'turn' 或 'message' 的key
        console.log(`\n\n========== 查找包含 turn 或 message 的key ==========\n`);
        const messageKeys = allItems.filter(item =>
            item.key.toLowerCase().includes('turn') ||
            item.key.toLowerCase().includes('message')
        );

        console.log(`找到 ${messageKeys.length} 个相关key:`);
        messageKeys.forEach((item, index) => {
            console.log(`\n--- Key ${index + 1}: ${item.key} ---`);
            try {
                const parsed = JSON.parse(item.value);
                console.log('  Type:', typeof parsed);
                if (Array.isArray(parsed)) {
                    console.log('  Is Array: true, Length:', parsed.length);
                    if (parsed.length > 0) {
                        console.log('  First item keys:', Object.keys(parsed[0]));
                        console.log('  First item sample:', JSON.stringify(parsed[0], null, 2).substring(0, 2000));
                    }
                } else if (typeof parsed === 'object' && parsed !== null) {
                    console.log('  Keys:', Object.keys(parsed));
                    console.log('  Full value:', JSON.stringify(parsed, null, 2).substring(0, 3000));
                }
            } catch (e) {
                console.log('  Not JSON, value preview:', item.value.substring(0, 300));
            }
        });

        db.close();
    } catch (e) {
        console.error('Error:', e.message);
        console.error('Stack:', e.stack);
    }
}

// 检查两个数据库
checkDatabase(globalPath, 'globalStorage/state.vscdb');
checkDatabase(workspacePath, 'workspaceStorage/state.vscdb');
