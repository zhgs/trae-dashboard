const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const os = require('os');

function expandTilde(pathStr) {
    if (pathStr.startsWith('~/') || pathStr === '~') {
        const home = os.homedir();
        return path.join(home, pathStr.slice(2));
    }
    return pathStr;
}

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

// 工作区存储目录
const WORKSPACE_STORAGE_PATH = expandTilde('~/Library/Application Support/Trae CN/User/workspaceStorage');

console.log('========================================');
console.log('检查数据库中的会话数据');
console.log('========================================');

// 获取所有子目录
const entries = fs.readdirSync(WORKSPACE_STORAGE_PATH, { withFileTypes: true });
const workspaceDirs = entries.filter(e => {
    if (!e.isDirectory()) return false;
    const dbPath = path.join(WORKSPACE_STORAGE_PATH, e.name, 'state.vscdb');
    return fs.existsSync(dbPath);
});

console.log(`\n找到 ${workspaceDirs.length} 个包含数据库的工作区目录`);

// 检查每个数据库
let totalIcubeKeys = 0;
let totalOriginalKeys = 0;
let databasesWithIcubeData = [];
let databasesWithOriginalData = [];

for (const dir of workspaceDirs) {
    const dbPath = path.join(WORKSPACE_STORAGE_PATH, dir.name, 'state.vscdb');

    try {
        const db = new Database(dbPath, { readonly: true });

        // 读取所有key
        const rows = db.prepare('SELECT key, value FROM ItemTable').all();

        // 分类统计
        const icubeKeys = [];
        const originalKeys = [];

        for (const row of rows) {
            const key = row.key;
            if (isIcubeKey(key)) {
                icubeKeys.push(key);
            } else if (isOriginalKey(key)) {
                originalKeys.push(key);
            }
        }

        if (icubeKeys.length > 0) {
            totalIcubeKeys += icubeKeys.length;
            databasesWithIcubeData.push({
                dir: dir.name,
                keys: icubeKeys,
                totalKeys: rows.length
            });
        }

        if (originalKeys.length > 0) {
            totalOriginalKeys += originalKeys.length;
            databasesWithOriginalData.push({
                dir: dir.name,
                keys: originalKeys,
                totalKeys: rows.length
            });
        }

        db.close();

    } catch (e) {
        console.log(`\n❌ 无法读取数据库 ${dbPath}: ${e.message}`);
    }
}

console.log(`\n========================================`);
console.log('统计结果');
console.log('========================================');
console.log(`\n总数据库数: ${workspaceDirs.length}`);
console.log(`包含 icube 格式数据的数据库: ${databasesWithIcubeData.length} 个`);
console.log(`包含原有格式数据的数据库: ${databasesWithOriginalData.length} 个`);

if (databasesWithIcubeData.length > 0) {
    console.log(`\n\n========================================`);
    console.log('详细分析 icube 格式数据');
    console.log('========================================');

    for (const dbInfo of databasesWithIcubeData.slice(0, 3)) {  // 只显示前3个
        const dbPath = path.join(WORKSPACE_STORAGE_PATH, dbInfo.dir, 'state.vscdb');

        console.log(`\n📁 目录: ${dbInfo.dir}`);
        console.log(`   数据库路径: ${dbPath}`);
        console.log(`   总key数: ${dbInfo.totalKeys}`);
        console.log(`   icube相关key: ${dbInfo.keys.length} 个`);

        try {
            const db = new Database(dbPath, { readonly: true });

            // 检查是否有 memento/icube-ai-agent-storage
            const icubeStorageRow = db.prepare("SELECT key, value FROM ItemTable WHERE key = 'memento/icube-ai-agent-storage'").get();

            if (icubeStorageRow) {
                console.log(`\n   ✅ 找到 memento/icube-ai-agent-storage`);

                try {
                    const value = JSON.parse(icubeStorageRow.value);

                    console.log(`      结构: ${JSON.stringify(Object.keys(value))}`);

                    if (value.list && Array.isArray(value.list)) {
                        console.log(`      包含 ${value.list.length} 个 session`);

                        if (value.list.length > 0) {
                            const firstSession = value.list[0];
                            console.log(`      第一个session结构: ${JSON.stringify(Object.keys(firstSession))}`);
                            console.log(`      第一个session ID: ${firstSession.sessionId}`);
                            console.log(`      第一个session messages数量: ${firstSession.messages?.length || 0}`);

                            // 检查是否有非空的messages
                            const sessionsWithMessages = value.list.filter(s => s.messages && s.messages.length > 0);
                            console.log(`      有消息的session数量: ${sessionsWithMessages.length}`);
                        }
                    }
                } catch (e) {
                    console.log(`      ❌ 解析失败: ${e.message}`);
                }
            }

            // 检查是否有 icube-ai-agent-storage-input-history
            const inputHistoryRow = db.prepare("SELECT key, value FROM ItemTable WHERE key = 'icube-ai-agent-storage-input-history'").get();

            if (inputHistoryRow) {
                console.log(`\n   ✅ 找到 icube-ai-agent-storage-input-history`);

                try {
                    const value = JSON.parse(inputHistoryRow.value);
                    console.log(`      包含 ${Array.isArray(value) ? value.length : 0} 条记录`);

                    if (Array.isArray(value) && value.length > 0) {
                        const firstItem = value[0];
                        console.log(`      第一条记录结构: ${JSON.stringify(Object.keys(firstItem))}`);
                    }
                } catch (e) {
                    console.log(`      ❌ 解析失败: ${e.message}`);
                }
            }

            // 检查是否有 icube_session_agent_map
            const sessionAgentMapRow = db.prepare("SELECT key, value FROM ItemTable WHERE key = 'icube_session_agent_map'").get();

            if (sessionAgentMapRow) {
                console.log(`\n   ✅ 找到 icube_session_agent_map`);

                try {
                    const value = JSON.parse(sessionAgentMapRow.value);
                    console.log(`      包含 ${Object.keys(value).length} 个映射`);
                } catch (e) {
                    console.log(`      ❌ 解析失败: ${e.message}`);
                }
            }

            db.close();

        } catch (e) {
            console.log(`\n   ❌ 读取数据库失败: ${e.message}`);
        }
    }
}

if (databasesWithOriginalData.length > 0) {
    console.log(`\n\n========================================`);
    console.log('详细分析原有格式数据');
    console.log('========================================');

    for (const dbInfo of databasesWithOriginalData.slice(0, 2)) {  // 只显示前2个
        console.log(`\n📁 目录: ${dbInfo.dir}`);
        console.log(`   原有格式key: ${dbInfo.keys.length} 个`);
        console.log(`   示例key: ${dbInfo.keys.slice(0, 3).join(', ')}`);
    }
}

console.log(`\n\n========================================`);
console.log('总结');
console.log('========================================');

if (databasesWithIcubeData.length === 0 && databasesWithOriginalData.length === 0) {
    console.log('\n❌ 没有找到任何会话数据格式');
    console.log('\n可能的原因:');
    console.log('1. Trae CN 使用了新的存储格式');
    console.log('2. 数据库中确实没有会话数据');
} else if (databasesWithIcubeData.length > 0) {
    console.log(`\n✅ 找到 ${databasesWithIcubeData.length} 个数据库包含 icube 格式数据`);
    console.log('\n💡 新的解析逻辑应该能够解析这些数据');
    console.log('\n请确保:');
    console.log('1. 后端服务使用的是最新的代码（包含我们的修改）');
    console.log('2. 在前端点击"立即扫描"按钮重新扫描');
    console.log('3. 检查日志文件 backend/data/logs/ 查看是否有错误');
} else {
    console.log(`\n✅ 找到 ${databasesWithOriginalData.length} 个数据库包含原有格式数据`);
    console.log('\n💡 原有的解析逻辑应该能够解析这些数据');
}

console.log('\n');
