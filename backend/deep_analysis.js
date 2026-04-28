const Database = require('better-sqlite3');
const path = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/workspaceStorage/f2b59dd71a6812488c8b4422770b36c1/state.vscdb';

try {
    const db = new Database(path, { readonly: true });

    const allItems = db.prepare('SELECT key, value FROM ItemTable').all();

    console.log('=== 深度分析会话数据存储位置 ===\n');

    // 1. 检查所有可能的存储模式
    console.log('1. 检查所有key中可能的会话存储模式:');

    // 定义可能的key模式
    const possiblePatterns = [
        { name: 'icube-ai-agent-storage', pattern: /icube.*agent.*storage/i },
        { name: 'ChatSessionStore', pattern: /ChatSessionStore/i },
        { name: 'chat.*storage', pattern: /chat.*storage/i },
        { name: 'ai.*chat', pattern: /ai.*chat/i },
        { name: 'session', pattern: /session/i },
        { name: 'memento', pattern: /memento/i },
        { name: 'history', pattern: /history/i },
    ];

    possiblePatterns.forEach(({ name, pattern }) => {
        const matches = allItems.filter(item => pattern.test(item.key));
        console.log(`\n   ${name}: 找到 ${matches.length} 个匹配`);
        matches.forEach(item => {
            console.log(`     - ${item.key}`);
            try {
                const parsed = JSON.parse(item.value);
                console.log(`       类型: ${typeof parsed}`);
                if (Array.isArray(parsed)) {
                    console.log(`       数组长度: ${parsed.length}`);
                    if (parsed.length > 0) {
                        console.log(`       第一个元素: ${JSON.stringify(parsed[0]).substring(0, 200)}`);
                    }
                } else if (typeof parsed === 'object' && parsed !== null) {
                    console.log(`       对象keys: ${Object.keys(parsed).join(', ')}`);
                    // 检查是否有嵌套的数组或对象
                    for (const key in parsed) {
                        if (Array.isArray(parsed[key])) {
                            console.log(`       - ${key}: 数组[${parsed[key].length}]`);
                            if (parsed[key].length > 0) {
                                console.log(`         第一个元素keys: ${Object.keys(parsed[key][0]).join(', ')}`);
                            }
                        } else if (typeof parsed[key] === 'object' && parsed[key] !== null) {
                            console.log(`       - ${key}: 对象 { ${Object.keys(parsed[key]).join(', ')} }`);
                        }
                    }
                }
            } catch (e) {
                console.log(`       非JSON数据: ${item.value.substring(0, 100)}`);
            }
        });
    });

    // 2. 详细检查 memento/icube-ai-agent-storage
    console.log('\n\n2. 详细检查 memento/icube-ai-agent-storage:');
    const agentStorage = allItems.find(item => item.key === 'memento/icube-ai-agent-storage');
    if (agentStorage) {
        try {
            const parsed = JSON.parse(agentStorage.value);
            console.log('   完整结构:');
            console.log(JSON.stringify(parsed, null, 2));

            // 检查每个session的详细信息
            if (parsed.list && Array.isArray(parsed.list)) {
                console.log('\n   每个session的详细信息:');
                parsed.list.forEach((session, index) => {
                    console.log(`\n   Session ${index + 1}:`);
                    console.log(`     sessionId: ${session.sessionId}`);
                    console.log(`     isCurrent: ${session.isCurrent}`);
                    console.log(`     messages长度: ${session.messages ? session.messages.length : 0}`);
                    if (session.messages && session.messages.length > 0) {
                        console.log(`     第一条消息: ${JSON.stringify(session.messages[0]).substring(0, 300)}`);
                    }
                });
            }
        } catch (e) {
            console.log('   解析失败:', e.message);
        }
    }

    // 3. 检查是否有其他可能存储消息的位置
    console.log('\n\n3. 检查所有value中是否包含 "role" 或 "content" 字段 (消息的典型字段):');
    const itemsWithMessageFields = [];
    allItems.forEach(item => {
        try {
            const parsed = JSON.parse(item.value);

            const checkForMessageFields = (obj, depth = 0, path = '') => {
                if (depth > 10) return;
                if (!obj || typeof obj !== 'object') return;

                if (Array.isArray(obj)) {
                    obj.forEach((item, index) => {
                        checkForMessageFields(item, depth + 1, `${path}[${index}]`);
                    });
                } else {
                    // 检查是否有消息相关的字段
                    const hasRole = 'role' in obj;
                    const hasContent = 'content' in obj;
                    const hasText = 'text' in obj;
                    const hasMessage = 'message' in obj;

                    if (hasRole || hasContent || hasText || hasMessage) {
                        itemsWithMessageFields.push({
                            key: item.key,
                            path: path,
                            object: obj
                        });
                    }

                    // 递归检查嵌套对象
                    for (const key in obj) {
                        if (obj[key] && typeof obj[key] === 'object') {
                            checkForMessageFields(obj[key], depth + 1, path ? `${path}.${key}` : key);
                        }
                    }
                }
            };

            checkForMessageFields(parsed);
        } catch (e) {
            // 忽略非JSON数据
        }
    });

    console.log(`   找到 ${itemsWithMessageFields.length} 个可能包含消息字段的对象:`);
    itemsWithMessageFields.forEach((item, index) => {
        console.log(`\n   ${index + 1}. Key: ${item.key}`);
        console.log(`      Path: ${item.path || '(root)'}`);
        console.log(`      Object: ${JSON.stringify(item.object).substring(0, 500)}`);
    });

    // 4. 检查 ChatStore 中的 turnsHeight 对应的会话ID
    console.log('\n\n4. 检查 ChatStore 中的会话引用:');
    const chatStore = allItems.find(item => item.key === 'ChatStore');
    if (chatStore) {
        try {
            const parsed = JSON.parse(chatStore.value);
            if (parsed.state && parsed.state.turnsHeight) {
                const turnIds = Object.keys(parsed.state.turnsHeight);
                console.log(`   turnsHeight 中有 ${turnIds.length} 个turn ID:`);
                turnIds.forEach((id, index) => {
                    console.log(`     ${index + 1}. ${id} -> ${parsed.state.turnsHeight[id]}`);
                });

                // 检查这些turn ID是否与session ID相关
                const sessionIdsFromAgentMap = [];
                const sessionAgentMap = allItems.find(item => item.key === 'icube_session_agent_map');
                if (sessionAgentMap) {
                    const map = JSON.parse(sessionAgentMap.value);
                    sessionIdsFromAgentMap.push(...Object.keys(map));
                }

                const agentStorageSessions = [];
                if (agentStorage) {
                    const storage = JSON.parse(agentStorage.value);
                    if (storage.list) {
                        agentStorageSessions.push(...storage.list.map(s => s.sessionId));
                    }
                }

                console.log('\n   对比turn ID和session ID:');
                console.log(`   Session IDs from icube_session_agent_map: ${sessionIdsFromAgentMap.join(', ')}`);
                console.log(`   Session IDs from memento/icube-ai-agent-storage: ${agentStorageSessions.join(', ')}`);
                console.log(`   Turn IDs from ChatStore: ${turnIds.slice(0, 5).join(', ')}...`);
            }
        } catch (e) {
            console.log('   解析失败:', e.message);
        }
    }

    // 5. 检查是否有任何key以会话ID开头或包含会话ID
    console.log('\n\n5. 检查所有key是否包含已知的session ID:');
    const knownSessionIds = [];

    // 从icube_session_agent_map获取
    const sessionAgentMap = allItems.find(item => item.key === 'icube_session_agent_map');
    if (sessionAgentMap) {
        try {
            const map = JSON.parse(sessionAgentMap.value);
            knownSessionIds.push(...Object.keys(map));
        } catch (e) { }
    }

    // 从memento/icube-ai-agent-storage获取
    if (agentStorage) {
        try {
            const storage = JSON.parse(agentStorage.value);
            if (storage.list) {
                storage.list.forEach(s => {
                    if (!knownSessionIds.includes(s.sessionId)) {
                        knownSessionIds.push(s.sessionId);
                    }
                });
            }
        } catch (e) { }
    }

    console.log(`   已知的session ID: ${knownSessionIds.join(', ')}`);

    // 检查所有key是否包含这些session ID
    const keysWithSessionId = [];
    allItems.forEach(item => {
        knownSessionIds.forEach(sessionId => {
            if (item.key.includes(sessionId)) {
                keysWithSessionId.push({
                    key: item.key,
                    sessionId: sessionId
                });
            }
        });
    });

    console.log(`\n   包含session ID的key: ${keysWithSessionId.length} 个`);
    keysWithSessionId.forEach(item => {
        console.log(`     - ${item.key} (包含: ${item.sessionId})`);
    });

    db.close();
} catch (e) {
    console.error('Error:', e.message);
    console.error('Stack:', e.stack);
}
