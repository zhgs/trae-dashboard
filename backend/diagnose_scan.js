const fs = require('fs');
const path = require('path');
const os = require('os');

// 展开波浪号
function expandTilde(pathStr) {
    if (pathStr.startsWith('~/') || pathStr === '~') {
        const home = os.homedir();
        return path.join(home, pathStr.slice(2));
    }
    return pathStr;
}

// 默认扫描路径
const DEFAULT_WORKSPACE_PATH = expandTilde('~/Library/Application Support/Trae CN/User/workspaceStorage');
const CONFIG_PATH = path.join(__dirname, 'data', 'config.json');

console.log('========================================');
console.log('扫描诊断工具');
console.log('========================================');

// 1. 检查工作区存储目录
console.log('\n1. 检查工作区存储目录:');
console.log(`   路径: ${DEFAULT_WORKSPACE_PATH}`);

if (!fs.existsSync(DEFAULT_WORKSPACE_PATH)) {
    console.log(`   ❌ 目录不存在`);
} else {
    console.log(`   ✅ 目录存在`);
    
    // 列出子目录
    const entries = fs.readdirSync(DEFAULT_WORKSPACE_PATH, { withFileTypes: true });
    const workspaceDirs = entries.filter(e => e.isDirectory());
    
    console.log(`   子目录数量: ${workspaceDirs.length}`);
    
    if (workspaceDirs.length > 0) {
        console.log('\n   子目录详情:');
        for (const dir of workspaceDirs.slice(0, 10)) {  // 只显示前10个
            const dirPath = path.join(DEFAULT_WORKSPACE_PATH, dir.name);
            const dbPath = path.join(dirPath, 'state.vscdb');
            
            console.log(`\n   - 目录: ${dir.name}`);
            console.log(`     完整路径: ${dirPath}`);
            console.log(`     state.vscdb 存在: ${fs.existsSync(dbPath) ? '✅' : '❌'}`);
            
            if (fs.existsSync(dbPath)) {
                const stats = fs.statSync(dbPath);
                console.log(`     数据库大小: ${(stats.size / 1024).toFixed(2)} KB`);
                console.log(`     修改时间: ${new Date(stats.mtimeMs).toLocaleString()}`);
            }
        }
        
        if (workspaceDirs.length > 10) {
            console.log(`\n   ... 还有 ${workspaceDirs.length - 10} 个目录未显示`);
        }
    }
}

// 2. 检查配置文件
console.log('\n\n2. 检查配置文件:');
console.log(`   路径: ${CONFIG_PATH}`);

if (!fs.existsSync(CONFIG_PATH)) {
    console.log(`   ❌ 配置文件不存在`);
    console.log(`   💡 需要先启动后端服务初始化配置`);
} else {
    console.log(`   ✅ 配置文件存在`);
    
    try {
        const configContent = fs.readFileSync(CONFIG_PATH, 'utf-8');
        const config = JSON.parse(configContent);
        
        console.log('\n   配置详情:');
        console.log(`   - 版本: ${config.version}`);
        console.log(`   - 更新时间: ${new Date(config.updatedAt).toLocaleString()}`);
        
        if (config.paths && config.paths.length > 0) {
            console.log(`\n   - 扫描路径 (${config.paths.length} 个):`);
            for (const p of config.paths) {
                const expandedPath = expandTilde(p.path);
                const exists = fs.existsSync(expandedPath);
                console.log(`     * ${p.id}`);
                console.log(`       路径: ${p.path}`);
                console.log(`       启用: ${p.enabled ? '✅' : '❌'}`);
                console.log(`       目录存在: ${exists ? '✅' : '❌'}`);
                
                if (exists) {
                    const entries = fs.readdirSync(expandedPath, { withFileTypes: true });
                    const dbDirs = entries.filter(e => {
                        if (!e.isDirectory()) return false;
                        const dbPath = path.join(expandedPath, e.name, 'state.vscdb');
                        return fs.existsSync(dbPath);
                    });
                    console.log(`       包含数据库的子目录: ${dbDirs.length} 个`);
                }
            }
        } else {
            console.log(`\n   - 扫描路径: 0 个 (未配置)`);
            console.log(`   💡 需要在前端添加扫描路径，默认路径是: ${DEFAULT_WORKSPACE_PATH}`);
        }
        
    } catch (e) {
        console.log(`   ❌ 读取配置文件失败: ${e.message}`);
    }
}

// 3. 检查应用数据库
console.log('\n\n3. 检查应用数据库:');
const appDbPath = path.join(__dirname, 'data', 'app.db');
console.log(`   路径: ${appDbPath}`);

if (!fs.existsSync(appDbPath)) {
    console.log(`   ❌ 应用数据库不存在`);
} else {
    console.log(`   ✅ 应用数据库存在`);
    const stats = fs.statSync(appDbPath);
    console.log(`   大小: ${(stats.size / 1024).toFixed(2)} KB`);
    
    // 尝试使用better-sqlite3读取
    try {
        const Database = require('better-sqlite3');
        const db = new Database(appDbPath, { readonly: true });
        
        // 检查表是否存在
        const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
        console.log(`\n   数据库表: ${tables.map(t => t.name).join(', ')}`);
        
        // 检查workspaces表
        const workspaceCount = db.prepare("SELECT COUNT(*) as count FROM workspaces").get().count;
        console.log(`   工作区数量: ${workspaceCount}`);
        
        // 检查conversations表
        const convCount = db.prepare("SELECT COUNT(*) as count FROM conversations").get().count;
        console.log(`   会话数量: ${convCount}`);
        
        // 检查messages表
        const msgCount = db.prepare("SELECT COUNT(*) as count FROM messages").get().count;
        console.log(`   消息数量: ${msgCount}`);
        
        db.close();
        
    } catch (e) {
        console.log(`   ❌ 读取应用数据库失败: ${e.message}`);
    }
}

// 4. 提供建议
console.log('\n\n========================================');
console.log('诊断总结和建议');
console.log('========================================');

const issues = [];
const suggestions = [];

// 检查问题
if (!fs.existsSync(DEFAULT_WORKSPACE_PATH)) {
    issues.push('工作区存储目录不存在');
    suggestions.push('请确认 Trae CN 已安装并使用过');
}

const configExists = fs.existsSync(CONFIG_PATH);
let hasEnabledPaths = false;

if (configExists) {
    try {
        const configContent = fs.readFileSync(CONFIG_PATH, 'utf-8');
        const config = JSON.parse(configContent);
        hasEnabledPaths = config.paths && config.paths.some(p => p.enabled);
    } catch (e) {}
}

if (!configExists || !hasEnabledPaths) {
    issues.push('没有配置或启用扫描路径');
    suggestions.push('请在前端添加扫描路径，默认路径是: ' + DEFAULT_WORKSPACE_PATH);
    suggestions.push('添加路径后，请点击"立即扫描"按钮');
}

let hasConversations = false;
if (fs.existsSync(appDbPath)) {
    try {
        const Database = require('better-sqlite3');
        const db = new Database(appDbPath, { readonly: true });
        const convCount = db.prepare("SELECT COUNT(*) as count FROM conversations").get().count;
        hasConversations = convCount > 0;
        db.close();
    } catch (e) {}
}

if (!hasConversations && hasEnabledPaths) {
    issues.push('已配置扫描路径但没有会话数据');
    suggestions.push('请点击"立即扫描"按钮扫描工作区');
    suggestions.push('如果扫描后仍无数据，请检查数据库中是否有 icube-ai-agent-storage 格式的数据');
}

if (issues.length === 0) {
    console.log('\n✅ 未发现明显问题');
    console.log('\n如果会话管理仍无数据，请尝试:');
    console.log('1. 点击"立即扫描"按钮重新扫描');
    console.log('2. 检查日志文件 backend/data/logs/ 查看是否有错误');
    console.log('3. 确认数据库中有 icube-ai-agent-storage 格式的数据');
} else {
    console.log('\n❌ 发现以下问题:');
    issues.forEach((issue, i) => console.log(`   ${i + 1}. ${issue}`));
    
    console.log('\n💡 建议:');
    suggestions.forEach((suggestion, i) => console.log(`   ${i + 1}. ${suggestion}`));
}

console.log('\n');
