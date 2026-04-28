#!/bin/bash

# ============================================================
# Trae Dashboard - 依赖安装脚本
# ============================================================
# 用法: ./scripts/install.sh
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Trae Dashboard - 依赖安装脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查 Node.js 是否安装
check_node() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        echo -e "${GREEN}✓ Node.js 已安装: ${NODE_VERSION}${NC}"
        return 0
    else
        echo -e "${RED}✗ Node.js 未安装${NC}"
        echo -e "${YELLOW}请先安装 Node.js 18+ 版本${NC}"
        echo -e "${YELLOW}下载地址: https://nodejs.org/${NC}"
        return 1
    fi
}

# 检查 npm 是否安装
check_npm() {
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        echo -e "${GREEN}✓ npm 已安装: ${NPM_VERSION}${NC}"
        return 0
    else
        echo -e "${RED}✗ npm 未安装${NC}"
        return 1
    fi
}

# 安装后端依赖
install_backend() {
    echo ""
    echo -e "${BLUE}----------------------------------------${NC}"
    echo -e "${BLUE}  安装后端依赖...${NC}"
    echo -e "${BLUE}----------------------------------------${NC}"
    echo ""

    cd "$PROJECT_DIR/backend"
    
    if [ -d "node_modules" ]; then
        echo -e "${YELLOW}检测到已存在的 node_modules，正在清理...${NC}"
        rm -rf node_modules
    fi
    
    if [ -f "package-lock.json" ]; then
        echo -e "${YELLOW}正在安装依赖 (使用 package-lock.json)...${NC}"
        npm ci
    else
        echo -e "${YELLOW}正在安装依赖...${NC}"
        npm install
    fi
    
    echo -e "${GREEN}✓ 后端依赖安装完成${NC}"
}

# 安装前端依赖
install_frontend() {
    echo ""
    echo -e "${BLUE}----------------------------------------${NC}"
    echo -e "${BLUE}  安装前端依赖...${NC}"
    echo -e "${BLUE}----------------------------------------${NC}"
    echo ""

    cd "$PROJECT_DIR/frontend"
    
    if [ -d "node_modules" ]; then
        echo -e "${YELLOW}检测到已存在的 node_modules，正在清理...${NC}"
        rm -rf node_modules
    fi
    
    if [ -f "package-lock.json" ]; then
        echo -e "${YELLOW}正在安装依赖 (使用 package-lock.json)...${NC}"
        npm ci
    else
        echo -e "${YELLOW}正在安装依赖...${NC}"
        npm install
    fi
    
    echo -e "${GREEN}✓ 前端依赖安装完成${NC}"
}

# 主流程
main() {
    echo -e "${BLUE}项目目录: ${PROJECT_DIR}${NC}"
    echo ""

    # 检查环境
    echo -e "${BLUE}检查环境...${NC}"
    if ! check_node; then
        exit 1
    fi
    
    if ! check_npm; then
        exit 1
    fi

    # 询问用户安装哪些依赖
    echo ""
    echo -e "${YELLOW}请选择要安装的依赖:${NC}"
    echo "1) 仅后端"
    echo "2) 仅前端"
    echo "3) 全部 (默认)"
    read -p "请输入选项 (1/2/3): " choice
    
    case $choice in
        1)
            install_backend
            ;;
        2)
            install_frontend
            ;;
        *)
            install_backend
            install_frontend
            ;;
    esac

    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}  依赖安装完成！${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${YELLOW}下一步:${NC}"
    echo "  1. 运行 ./scripts/init.sh 初始化项目"
    echo "  2. 运行 ./scripts/start.sh 启动服务"
    echo ""
}

main "$@"
