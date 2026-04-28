const Database = require('better-sqlite3');
const path = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/workspaceStorage/f2b59dd71a6812488c8b4422770b36c1/state.vscdb';

try {
    const db = new Database(path, { readonly: true });

    // 获取所有数据
    const allItems = db.prepare('SELECT key, value FROM ItemTable').all();

    console.log('=== 深入分析会话数据 ===\n');

    // 1. 查找包含 'ai-chat' 或 'session' 的key
    console.log('1. 查找包含 ai-chat 或 session 的key:');
    const sessionRelatedKeys = allItems.filter(item =>
        item.key.toLowerCase().includes('ai-chat') ||
        item.key.toLowerCase().includes('session')
    );
    console.log(`   找到 ${sessionRelatedKeys.length} 个相关key:`);
    sessionRelatedKeys.forEach(item => {
        console.log(`   - ${item.key}`);
        try {
            const parsed = JSON.parse(item.value);
            console.log(`     类型: ${typeof parsed}`);
            if (Array.isArray(parsed)) {
                console.log(`     是数组，长度: ${parsed.length}`);
            } else if (typeof parsed === 'object' && parsed !== null) {
                console.log(`     包含的key: ${Object.keys(parsed).join(', ')}`);
            }
        } catch (e) {
            console.log(`     值预览: ${item.value.substring(0, 100)}`);
        }
    });

    // 2. 详细查看 icube_session_agent_map
    console.log('\n\n2. 详细查看 icube_session_agent_map:');
    const sessionAgentMap = allItems.find(item => item.key === 'icube_session_agent_map');
    if (sessionAgentMap) {
        try {
            const parsed = JSON.parse(sessionAgentMap.value);
            console.log('   会话ID列表:');
            Object.keys(parsed).forEach((sessionId, index) => {
                console.log(`     ${index + 1}. ${sessionId} -> ${parsed[sessionId]}`);
            });
        } catch (e) {
            console.log('   解析失败:', e.message);
        }
    } else {
        console.log('   未找到 icube_session_agent_map');
    }

    // 3. 查找可能包含实际会话消息的key
    console.log('\n\n3. 查找可能包含实际会话消息的key:');
    console.log('   检查所有key，寻找可能包含会话数据的模式...');

    // 尝试查找可能的会话数据key模式
    const possibleSessionKeys = [];
    const sessionIds = sessionAgentMap ? Object.keys(JSON.parse(sessionAgentMap.value)) : [];

    allItems.forEach(item => {
        // 检查key是否包含任何会话ID
        const containsSessionId = sessionIds.some(id => item.key.includes(id));
        if (containsSessionId) {
            possibleSessionKeys.push(item);
        }

        // 检查key是否包含 'chat' 但不是 'ai-chat:sessionRelation'
        if (item.key.toLowerCase().includes('chat') &&
            !item.key.toLowerCase().includes('sessionrelation')) {
            possibleSessionKeys.push(item);
        }

        // 检查key是否包含 'icube' 且不是 'icube_session_agent_map'
        if (item.key.toLowerCase().includes('icube') &&
            item.key !== 'icube_session_agent_map') {
            possibleSessionKeys.push(item);
        }
    });

    // 去重
    const uniquePossibleKeys = [...new Map(possibleSessionKeys.map(item => [item.key, item])).values()];

    console.log(`   找到 ${uniquePossibleKeys.length} 个可能的会话数据key:`);
    uniquePossibleKeys.forEach((item, index) => {
        console.log(`\n   --- 可能的会话数据key ${index + 1}: ${item.key} ---`);
        try {
            const parsed = JSON.parse(item.value);
            console.log(`     类型: ${typeof parsed}`);
            if (Array.isArray(parsed)) {
                console.log(`     是数组，长度: ${parsed.length}`);
                if (parsed.length > 0) {
                    console.log(`     第一个元素结构: ${JSON.stringify(parsed[0], null, 2).substring(0, 500)}`);
                }
            } else if (typeof parsed === 'object' && parsed !== null) {
                console.log(`     包含的key: ${JSON.stringify(Object.keys(parsed))}`);
                console.log(`     完整内容: ${JSON.stringify(parsed, null, 2).substring(0, 2000)}`);
            }
        } catch (e) {
            console.log(`     解析失败: ${e.message}`);
            console.log(`     值预览: ${item.value.substring(0, 300)}`);
        }
    });

    // 4. 检查 ChatStore
    console.log('\n\n4. 详细查看 ChatStore:');
    const chatStore = allItems.find(item => item.key === 'ChatStore');
    if (chatStore) {
        try {
            const parsed = JSON.parse(chatStore.value);
            console.log('   完整内容:');
            console.log(JSON.stringify(parsed, null, 2));
        } catch (e) {
            console.log('   解析失败:', e.message);
        }
    } else {
        console.log('   未找到 ChatStore');
    }

    // 5. 检查是否有其他可能的存储位置
    console.log('\n\n5. 检查所有key的完整列表，寻找可能遗漏的模式:');
    console.log('   所有key按字母顺序排列:');
    const sortedKeys = [...allItems].sort((a, b) => a.key.localeCompare(b.key));
    sortedKeys.forEach((item, index) => {
        console.log(`   ${String(index + 1).padStart(3, '0')}. ${item.key}`);
    });

    // 6. 检查是否有任何可能包含消息数组的数据
    console.log('\n\n6. 检查所有value中是否包含 "messages" 或 "turns" 字段:');
    const itemsWithMessages = [];
    allItems.forEach(item => {
        try {
            const parsed = JSON.parse(item.value);
            if (parsed && typeof parsed === 'object') {
                // 检查是否包含 messages 或 turns 字段
                if (parsed.messages || parsed.turns || parsed.history || parsed.chatHistory) {
                    itemsWithMessages.push(item);
                }
                // 检查嵌套对象
                const checkNested = (obj, depth = 0) => {
                    if (depth > 5) return;
                    for (const key in obj) {
                        if (['messages', 'turns', 'history', 'chatHistory'].includes(key)) {
                            itemsWithMessages.push(item);
                            return;
                        }
                        if (obj[key] && typeof obj[key] === 'object') {
                            checkNested(obj[key], depth + 1);
                        }
                    }
                };
                checkNested(parsed);
            }
        } catch (e) {
            // 忽略非JSON数据
        }
    });

    const uniqueItemsWithMessages = [...new Map(itemsWithMessages.map(item => [item.key, item])).values()];
    console.log(`   找到 ${uniqueItemsWithMessages.length} 个可能包含消息的数据:`);
    uniqueItemsWithMessages.forEach(item => {
        console.log(`\n   - ${item.key}`);
        try {
            const parsed = JSON.parse(item.value);
            console.log(`     结构: ${JSON.stringify(parsed, null, 2).substring(0, 1000)}`);
        } catch (e) {
            console.log(`     解析失败: ${e.message}`);
        }
    });

    db.close();
} catch (e) {
    console.error('Error:', e.message);
    console.error('Stack:', e.stack);
}
