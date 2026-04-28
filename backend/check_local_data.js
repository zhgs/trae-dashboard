const Database = require('better-sqlite3');
const globalPath = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/globalStorage/state.vscdb';

try {
    const db = new Database(globalPath, { readonly: true });

    console.log('=== 详细检查 localAgentData 和 localModelData ===\n');

    const allItems = db.prepare('SELECT key, value FROM ItemTable').all();

    // 查找 localAgentData 相关的key
    const agentDataKeys = allItems.filter(item =>
        item.key.includes('localAgentData') ||
        item.key.includes('localModelData')
    );

    console.log(`找到 ${agentDataKeys.length} 个相关key:\n`);

    agentDataKeys.forEach((item, index) => {
        console.log(`\n--- Key ${index + 1}: ${item.key} ---`);
        console.log(`  Value type: ${typeof item.value}`);
        console.log(`  Value length: ${item.value.length}`);
        console.log(`  Value preview (first 500 chars): ${item.value.substring(0, 500)}`);

        // 尝试解析为JSON
        try {
            const parsed = JSON.parse(item.value);
            console.log(`  Successfully parsed as JSON!`);
            console.log(`  Parsed type: ${typeof parsed}`);
            if (Array.isArray(parsed)) {
                console.log(`  Is Array: true, Length: ${parsed.length}`);
                if (parsed.length > 0) {
                    console.log(`  First item keys: ${Object.keys(parsed[0])}`);
                    console.log(`  First item sample: ${JSON.stringify(parsed[0], null, 2).substring(0, 2000)}`);
                }
            } else if (typeof parsed === 'object' && parsed !== null) {
                console.log(`  Keys: ${Object.keys(parsed)}`);
                console.log(`  Full value: ${JSON.stringify(parsed, null, 2).substring(0, 3000)}`);
            }
        } catch (e) {
            console.log(`  Not valid JSON: ${e.message}`);

            // 检查是否是base64编码
            try {
                const decoded = Buffer.from(item.value, 'base64').toString('utf8');
                console.log(`  Trying base64 decode...`);
                console.log(`  Decoded preview (first 500 chars): ${decoded.substring(0, 500)}`);

                // 尝试解析解码后的内容
                try {
                    const parsedDecoded = JSON.parse(decoded);
                    console.log(`  Successfully parsed decoded content as JSON!`);
                    console.log(`  Parsed type: ${typeof parsedDecoded}`);
                    if (Array.isArray(parsedDecoded)) {
                        console.log(`  Is Array: true, Length: ${parsedDecoded.length}`);
                        if (parsedDecoded.length > 0) {
                            console.log(`  First item keys: ${Object.keys(parsedDecoded[0])}`);
                            console.log(`  First item sample: ${JSON.stringify(parsedDecoded[0], null, 2).substring(0, 2000)}`);
                        }
                    } else if (typeof parsedDecoded === 'object' && parsedDecoded !== null) {
                        console.log(`  Keys: ${Object.keys(parsedDecoded)}`);
                        console.log(`  Full value: ${JSON.stringify(parsedDecoded, null, 2).substring(0, 3000)}`);
                    }
                } catch (e2) {
                    console.log(`  Decoded content is not valid JSON: ${e2.message}`);
                }
            } catch (e3) {
                console.log(`  Not base64 encoded: ${e3.message}`);
            }
        }
    });

    // 查找所有以 '69' 开头的key（看起来像是session或turn ID）
    console.log('\n\n=== 查找以 69 开头的key（可能是session/turn ID） ===\n');
    const idKeys = allItems.filter(item =>
        item.key.startsWith('69') ||
        item.key.includes('698') ||
        item.key.includes('69a') ||
        item.key.includes('69b') ||
        item.key.includes('69c') ||
        item.key.includes('69d') ||
        item.key.includes('69e')
    );

    console.log(`找到 ${idKeys.length} 个相关key:\n`);
    idKeys.slice(0, 20).forEach((item, index) => {
        console.log(`\n--- Key ${index + 1}: ${item.key} ---`);
        try {
            const parsed = JSON.parse(item.value);
            console.log(`  Type: ${typeof parsed}`);
            if (Array.isArray(parsed)) {
                console.log(`  Is Array: true, Length: ${parsed.length}`);
            } else if (typeof parsed === 'object' && parsed !== null) {
                console.log(`  Keys: ${Object.keys(parsed)}`);
                console.log(`  Value: ${JSON.stringify(parsed, null, 2).substring(0, 1000)}`);
            }
        } catch (e) {
            console.log(`  Value preview: ${item.value.substring(0, 200)}`);
        }
    });

    db.close();
} catch (e) {
    console.error('Error:', e.message);
    console.error('Stack:', e.stack);
}
