#!/bin/bash

# ============================================================
# Trae Dashboard - 项目初始化脚本
# ============================================================
# 用法: ./scripts/init.sh
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Trae Dashboard - 项目初始化脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 创建必要的目录
create_directories() {
    echo -e "${CYAN}创建必要的目录...${NC}"
    
    # 后端数据目录
    mkdir -p "$PROJECT_DIR/backend/data"
    mkdir -p "$PROJECT_DIR/backend/data/backups"
    
    # 日志目录
    mkdir -p "$PROJECT_DIR/logs"
    
    # 构建输出目录
    mkdir -p "$PROJECT_DIR/backend/dist"
    mkdir -p "$PROJECT_DIR/frontend/dist"
    
    echo -e "${GREEN}✓ 目录创建完成${NC}"
}

# 检查依赖是否已安装
check_dependencies() {
    echo ""
    echo -e "${CYAN}检查依赖安装状态...${NC}"
    
    if [ ! -d "$PROJECT_DIR/backend/node_modules" ]; then
        echo -e "${YELLOW}⚠ 后端依赖未安装${NC}"
        echo -e "${YELLOW}  请先运行: ./scripts/install.sh${NC}"
        read -p "是否现在安装后端依赖? (y/n): " install_backend
        if [ "$install_backend" = "y" ] || [ "$install_backend" = "Y" ]; then
            cd "$PROJECT_DIR/backend" && npm install
        fi
    else
        echo -e "${GREEN}✓ 后端依赖已安装${NC}"
    fi
    
    if [ ! -d "$PROJECT_DIR/frontend/node_modules" ]; then
        echo -e "${YELLOW}⚠ 前端依赖未安装${NC}"
        echo -e "${YELLOW}  请先运行: ./scripts/install.sh${NC}"
        read -p "是否现在安装前端依赖? (y/n): " install_frontend
        if [ "$install_frontend" = "y" ] || [ "$install_frontend" = "Y" ]; then
            cd "$PROJECT_DIR/frontend" && npm install
        fi
    else
        echo -e "${GREEN}✓ 前端依赖已安装${NC}"
    fi
}

# 编译 TypeScript
compile_typescript() {
    echo ""
    echo -e "${CYAN}编译后端 TypeScript...${NC}"
    
    cd "$PROJECT_DIR/backend"
    
    if npx tsc --noEmit 2>&1; then
        echo -e "${GREEN}✓ 后端 TypeScript 类型检查通过${NC}"
    else
        echo -e "${RED}✗ 后端 TypeScript 类型检查失败${NC}"
        echo -e "${YELLOW}请检查代码中的类型错误${NC}"
        exit 1
    fi
}

# 检查前端 TypeScript
check_frontend_typescript() {
    echo ""
    echo -e "${CYAN}检查前端 TypeScript...${NC}"
    
    cd "$PROJECT_DIR/frontend"
    
    if npx tsc --noEmit 2>&1; then
        echo -e "${GREEN}✓ 前端 TypeScript 类型检查通过${NC}"
    else
        echo -e "${RED}✗ 前端 TypeScript 类型检查失败${NC}"
        echo -e "${YELLOW}请检查代码中的类型错误${NC}"
        exit 1
    fi
}

# 创建环境配置文件
create_env_config() {
    echo ""
    echo -e "${CYAN}创建环境配置文件...${NC}"
    
    # 后端 .env 示例
    BACKEND_ENV="$PROJECT_DIR/backend/.env.example"
    cat > "$BACKEND_ENV" << 'EOF'
# ============================================================
# Trae Dashboard 后端环境配置
# ============================================================

# 服务端口
PORT=8081

# Node.js 环境
NODE_ENV=development

# 数据目录 (相对路径或绝对路径)
DATA_DIR=./data

# 日志级别 (debug, info, warn, error)
LOG_LEVEL=debug

# 日志保留天数
LOG_RETENTION_DAYS=30

# 监听配置
# WATCHER_ENABLED=true
# WATCHER_POLLING_INTERVAL=5000
# WATCHER_DEBOUNCE_MS=1000

# 自动扫描配置
# AUTO_SCAN_ON_STARTUP=false
# SCAN_CONCURRENCY=3
EOF

    echo -e "${GREEN}✓ 后端环境配置示例已创建: backend/.env.example${NC}"
    
    # 如果 .env 不存在，复制一份
    if [ ! -f "$PROJECT_DIR/backend/.env" ]; then
        cp "$BACKEND_ENV" "$PROJECT_DIR/backend/.env"
        echo -e "${GREEN}✓ 后端 .env 文件已创建${NC}"
    else
        echo -e "${YELLOW}ℹ 后端 .env 文件已存在，跳过${NC}"
    fi
}

# 显示配置说明
show_config_guide() {
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}  配置说明${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
    echo -e "${CYAN}1. 配置 Trae 工作区路径:${NC}"
    echo "   启动服务后，访问 http://localhost:5174/settings/paths"
    echo "   添加 Trae 的 state.vscdb 文件路径"
    echo ""
    echo -e "${CYAN}2. Trae 默认路径 (macOS):${NC}"
    echo "   ~/Library/Application Support/Trae/User/globalStorage/state.vscdb"
    echo ""
    echo -e "${CYAN}3. Trae 默认路径 (Windows):${NC}"
    echo "   %APPDATA%\\Trae\\User\\globalStorage\\state.vscdb"
    echo ""
    echo -e "${CYAN}4. Trae 默认路径 (Linux):${NC}"
    echo "   ~/.config/Trae/User/globalStorage/state.vscdb"
    echo ""
}

# 主流程
main() {
    echo -e "${BLUE}项目目录: ${PROJECT_DIR}${NC}"
    echo ""

    # 创建目录
    create_directories
    
    # 检查依赖
    check_dependencies
    
    # 检查 TypeScript
    compile_typescript
    check_frontend_typescript
    
    # 创建配置文件
    create_env_config
    
    # 显示说明
    show_config_guide

    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}  项目初始化完成！${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${YELLOW}下一步:${NC}"
    echo "  运行 ./scripts/start.sh 启动服务"
    echo ""
}

main "$@"
