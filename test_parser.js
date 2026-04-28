const Database = require('better-sqlite3');
const path = require('path');

// 测试数据库路径
const workspaceDbPath = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/workspaceStorage/f2b59dd71a6812488c8b4422770b36c1/state.vscdb';
const globalDbPath = '/Users/zhouguangsheng/Library/Application Support/Trae CN/User/globalStorage/state.vscdb';

// icube相关的key模式
const ICUBE_KEY_PATTERNS = [
    /^memento\/icube-ai-agent-storage$/,
    /^icube_session_agent_map$/,
    /^.*_ai-chat:sessionRelation:.*$/,
    /^chat\.ChatSessionStore\.index$/,
    /^icube-ai-agent-storage-input-history$/,
];

// 原有的key模式
const ORIGINAL_KEY_PATTERNS = [
    /^chat:/,
    /^ai\.conversation:/,
    /^ai\.chat:/,
    /^conversation:/,
    /^trae\.chat:/,
    /^trae\.conversation:/,
    /^trae_cn\.chat:/,
];

function isIcubeKey(key) {
    return ICUBE_KEY_PATTERNS.some(pattern => pattern.test(key));
}

function isOriginalKey(key) {
    return ORIGINAL_KEY_PATTERNS.some(pattern => pattern.test(key));
}

function analyzeDatabase(dbPath, name) {
    console.log(`\n========================================`);
    console.log(`分析 ${name} 数据库: ${dbPath}`);
    console.log(`========================================`);

    try {
        const db = new Database(dbPath, { readonly: true, fileMustExist: true });
        
        // 读取所有key
        const rows = db.prepare('SELECT key, value FROM ItemTable').all();
        console.log(`\n数据库中共有 ${rows.length} 条记录`);

        // 分类统计
        const icubeKeys = [];
        const originalKeys = [];
        const otherKeys = [];

        for (const row of rows) {
            const key = row.key;
            if (isIcubeKey(key)) {
                icubeKeys.push(key);
            } else if (isOriginalKey(key)) {
                originalKeys.push(key);
            } else {
                otherKeys.push(key);
            }
        }

        console.log(`\nKey分类统计:`);
        console.log(`  - icube相关key: ${icubeKeys.length} 个`);
        console.log(`  - 原有格式key: ${originalKeys.length} 个`);
        console.log(`  - 其他key: ${otherKeys.length} 个`);

        // 详细分析icube相关的key
        if (icubeKeys.length > 0) {
            console.log(`\n详细分析 icube 相关的key:`);
            
            for (const key of icubeKeys) {
                const row = rows.find(r => r.key === key);
                if (row) {
                    try {
                        const value = JSON.parse(row.value);
                        console.log(`\n  Key: ${key}`);
                        
                        if (key === 'memento/icube-ai-agent-storage') {
                            console.log(`    类型: icube-agent-storage`);
                            console.log(`    结构: ${JSON.stringify(Object.keys(value))}`);
                            if (value.list && Array.isArray(value.list)) {
                                console.log(`    包含 ${value.list.length} 个 session`);
                                if (value.list.length > 0) {
                                    const firstSession = value.list[0];
                                    console.log(`    第一个session结构: ${JSON.stringify(Object.keys(firstSession))}`);
                                    console.log(`    第一个session ID: ${firstSession.sessionId}`);
                                    console.log(`    第一个session messages数量: ${firstSession.messages?.length || 0}`);
                                }
                            }
                        } else if (key === 'icube_session_agent_map') {
                            console.log(`    类型: session agent map`);
                            console.log(`    包含 ${Object.keys(value).length} 个映射`);
                            if (Object.keys(value).length > 0) {
                                console.log(`    示例映射: ${JSON.stringify(Object.entries(value).slice(0, 3))}`);
                            }
                        } else if (key === 'icube-ai-agent-storage-input-history') {
                            console.log(`    类型: input history`);
                            console.log(`    包含 ${Array.isArray(value) ? value.length : 0} 条记录`);
                            if (Array.isArray(value) && value.length > 0) {
                                const firstItem = value[0];
                                console.log(`    第一条记录结构: ${JSON.stringify(Object.keys(firstItem))}`);
                                console.log(`    第一条记录inputText长度: ${firstItem.inputText?.length || 0}`);
                            }
                        } else {
                            console.log(`    类型: 其他 icube key`);
                            console.log(`    值类型: ${typeof value}`);
                        }
                    } catch (e) {
                        console.log(`\n  Key: ${key}`);
                        console.log(`    解析失败: ${e.message}`);
                    }
                }
            }
        }

        // 检查是否有原有格式的key
        if (originalKeys.length > 0) {
            console.log(`\n详细分析 原有格式 的key:`);
            for (const key of originalKeys.slice(0, 5)) {
                const row = rows.find(r => r.key === key);
                if (row) {
                    try {
                        const value = JSON.parse(row.value);
                        console.log(`\n  Key: ${key}`);
                        console.log(`    结构: ${JSON.stringify(Object.keys(value))}`);
                    } catch (e) {
                        console.log(`\n  Key: ${key}`);
                        console.log(`    解析失败: ${e.message}`);
                    }
                }
            }
        }

        db.close();
        return {
            total: rows.length,
            icubeKeys: icubeKeys.length,
            originalKeys: originalKeys.length,
            otherKeys: otherKeys.length,
            hasIcubeStorage: icubeKeys.includes('memento/icube-ai-agent-storage')
        };

    } catch (e) {
        console.error(`\n无法访问数据库: ${e.message}`);
        return null;
    }
}

// 模拟新的解析逻辑
function simulateNewParser(dbPath) {
    console.log(`\n========================================`);
    console.log(`模拟新的解析逻辑`);
    console.log(`========================================`);

    try {
        const db = new Database(dbPath, { readonly: true, fileMustExist: true });
        const rows = db.prepare('SELECT key, value FROM ItemTable').all();

        // 查找 icube-agent-storage
        const icubeStorageRow = rows.find(r => r.key === 'memento/icube-ai-agent-storage');
        
        if (icubeStorageRow) {
            console.log(`\n找到 icube-agent-storage，使用新的解析逻辑...`);
            
            // 解析 icube-agent-storage
            const icubeStorage = JSON.parse(icubeStorageRow.value);
            
            // 获取 session agent map
            const sessionAgentMapRow = rows.find(r => r.key === 'icube_session_agent_map');
            let sessionAgentMap = {};
            if (sessionAgentMapRow) {
                try {
                    sessionAgentMap = JSON.parse(sessionAgentMapRow.value);
                } catch (e) {
                    console.log(`  解析 session agent map 失败: ${e.message}`);
                }
            }

            // 获取 input history
            const inputHistoryRow = rows.find(r => r.key === 'icube-ai-agent-storage-input-history');
            let inputHistory = [];
            if (inputHistoryRow) {
                try {
                    inputHistory = JSON.parse(inputHistoryRow.value);
                } catch (e) {
                    console.log(`  解析 input history 失败: ${e.message}`);
                }
            }

            console.log(`\n解析结果:`);
            console.log(`  - icube-agent-storage 包含 ${icubeStorage.list?.length || 0} 个 session`);
            console.log(`  - session agent map 包含 ${Object.keys(sessionAgentMap).length} 个映射`);
            console.log(`  - input history 包含 ${inputHistory.length} 条记录`);

            // 模拟创建会话
            console.log(`\n创建的会话列表:`);
            if (icubeStorage.list && Array.isArray(icubeStorage.list)) {
                for (let i = 0; i < icubeStorage.list.length; i++) {
                    const session = icubeStorage.list[i];
                    const agentType = sessionAgentMap[session.sessionId] || 'unknown';
                    
                    // 尝试从input history创建消息
                    let messages = [];
                    if (session.messages && session.messages.length > 0) {
                        messages = session.messages;
                    } else if (inputHistory.length > 0) {
                        // 使用input history作为消息
                        messages = inputHistory.map((item, idx) => ({
                            role: 'user',
                            content: item.inputText,
                            idx
                        }));
                    }

                    console.log(`\n  会话 ${i + 1}:`);
                    console.log(`    - ID: ${session.sessionId}`);
                    console.log(`    - Agent类型: ${agentType}`);
                    console.log(`    - 消息数量: ${messages.length}`);
                    console.log(`    - 是否当前: ${session.isCurrent ? '是' : '否'}`);
                    
                    // 生成标题
                    let title = `Session (${agentType}) - ${session.sessionId.substring(0, 8)}`;
                    if (messages.length > 0) {
                        const firstUserMessage = messages.find(m => m.role === 'user');
                        if (firstUserMessage && firstUserMessage.content) {
                            const content = firstUserMessage.content.trim();
                            title = content.length <= 100 ? content : content.substring(0, 100) + '...';
                        }
                    }
                    console.log(`    - 标题: ${title}`);
                }
            }

        } else {
            console.log(`\n未找到 icube-agent-storage，使用原有的解析逻辑...`);
        }

        db.close();

    } catch (e) {
        console.error(`\n模拟解析失败: ${e.message}`);
    }
}

// 执行分析
console.log(`\n开始分析数据库...`);

const workspaceResult = analyzeDatabase(workspaceDbPath, 'Workspace');
const globalResult = analyzeDatabase(globalDbPath, 'GlobalStorage');

// 模拟新的解析逻辑
if (workspaceResult && workspaceResult.hasIcubeStorage) {
    simulateNewParser(workspaceDbPath);
}

console.log(`\n========================================`);
console.log(`分析完成`);
console.log(`========================================`);
console.log(`\n总结:`);
console.log(`  - Workspace数据库: ${workspaceResult ? `找到 ${workspaceResult.icubeKeys} 个 icube 相关key` : '无法访问'}`);
console.log(`  - GlobalStorage数据库: ${globalResult ? `找到 ${globalResult.icubeKeys} 个 icube 相关key` : '无法访问'}`);

if (workspaceResult && workspaceResult.hasIcubeStorage) {
    console.log(`\n✅ 新的解析逻辑应该能够解析这些数据！`);
    console.log(`\n主要修改点:`);
    console.log(`  1. dbReader.ts: 添加对 icube 相关 key 模式的支持`);
    console.log(`  2. itemTableParser.ts: 添加 parseIcubeAgentStorage 方法`);
    console.log(`  3. index.ts: 在 parseAll 中检测并使用新的解析逻辑`);
}
