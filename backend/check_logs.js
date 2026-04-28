const Database = require('better-sqlite3');
const path = require('path');

const APP_DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('========================================');
console.log('检查应用数据库中的日志');
console.log('========================================');

try {
    const db = new Database(APP_DB_PATH, { readonly: true });

    // 检查日志数量
    const logCount = db.prepare("SELECT COUNT(*) as count FROM logs").get().count;
    console.log(`\n日志总数: ${logCount}`);

    if (logCount > 0) {
        // 获取最近的100条日志
        const recentLogs = db.prepare(`
            SELECT id, timestamp, level, module, message, details
            FROM logs
            ORDER BY timestamp DESC
            LIMIT 100
        `).all();

        console.log(`\n最近的日志:`);
        console.log('----------------------------------------');

        for (const log of recentLogs) {
            const date = new Date(log.timestamp);
            const timeStr = date.toLocaleString();

            let levelIcon = 'ℹ️';
            if (log.level === 'error') levelIcon = '❌';
            else if (log.level === 'warn') levelIcon = '⚠️';
            else if (log.level === 'debug') levelIcon = '🔍';

            console.log(`\n[${timeStr}] ${levelIcon} [${log.level.toUpperCase()}] [${log.module}]`);
            console.log(`   ${log.message}`);

            if (log.details) {
                try {
                    const details = JSON.parse(log.details);
                    console.log(`   Details: ${JSON.stringify(details, null, 2).split('\n').map((line, i) => i === 0 ? `   ${line}` : `      ${line}`).join('\n')}`);
                } catch (e) {
                    console.log(`   Details: ${log.details}`);
                }
            }
        }

        // 统计各模块的日志数量
        const moduleStats = db.prepare(`
            SELECT module, level, COUNT(*) as count
            FROM logs
            GROUP BY module, level
            ORDER BY module, level
        `).all();

        console.log(`\n\n========================================`);
        console.log('日志统计');
        console.log('========================================');

        const modules = {};
        for (const stat of moduleStats) {
            if (!modules[stat.module]) {
                modules[stat.module] = { debug: 0, info: 0, warn: 0, error: 0 };
            }
            modules[stat.module][stat.level] = stat.count;
        }

        for (const [module, stats] of Object.entries(modules)) {
            console.log(`\n📁 ${module}:`);
            console.log(`   调试: ${stats.debug}, 信息: ${stats.info}, 警告: ${stats.warn}, 错误: ${stats.error}`);
        }

        // 特别检查扫描相关的日志
        const scanLogs = db.prepare(`
            SELECT id, timestamp, level, module, message, details
            FROM logs
            WHERE module IN ('scan', 'parser', 'scanner')
            ORDER BY timestamp DESC
            LIMIT 50
        `).all();

        if (scanLogs.length > 0) {
            console.log(`\n\n========================================`);
            console.log('扫描/解析相关日志');
            console.log('========================================');

            for (const log of scanLogs) {
                const date = new Date(log.timestamp);
                const timeStr = date.toLocaleString();

                let levelIcon = 'ℹ️';
                if (log.level === 'error') levelIcon = '❌';
                else if (log.level === 'warn') levelIcon = '⚠️';

                console.log(`\n[${timeStr}] ${levelIcon} [${log.module}] ${log.message}`);

                if (log.details) {
                    try {
                        const details = JSON.parse(log.details);
                        console.log(`   Details: ${JSON.stringify(details)}`);
                    } catch (e) {
                        console.log(`   Details: ${log.details}`);
                    }
                }
            }
        }
    }

    db.close();

} catch (e) {
    console.error(`❌ 读取日志失败: ${e.message}`);
}

console.log('\n');
