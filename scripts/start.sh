#!/bin/bash

# ============================================================
# Trae Dashboard - 项目启动脚本
# ============================================================
# 用法: 
#   ./scripts/start.sh          # 启动前后端服务
#   ./scripts/start.sh backend  # 仅启动后端
#   ./scripts/start.sh frontend # 仅启动前端
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/.running_pids"

# 清理函数
cleanup() {
    echo ""
    echo -e "${YELLOW}正在停止服务...${NC}"
    
    if [ -f "$PID_FILE" ]; then
        while read -r pid name; do
            if kill -0 "$pid" 2>/dev/null; then
                echo -e "${YELLOW}停止 ${name} (PID: ${pid})...${NC}"
                kill "$pid" 2>/dev/null || true
            fi
        done < "$PID_FILE"
        rm -f "$PID_FILE"
    fi
    
    # 额外检查常见端口
    for port in 8081 5174; do
        pids=$(lsof -ti:$port 2>/dev/null || true)
        if [ -n "$pids" ]; then
            echo -e "${YELLOW}清理端口 ${port} 上的进程...${NC}"
            kill -9 $pids 2>/dev/null || true
        fi
    done
    
    echo -e "${GREEN}✓ 所有服务已停止${NC}"
    exit 0
}

# 设置信号处理
trap cleanup SIGINT SIGTERM SIGQUIT

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Trae Dashboard - 启动脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 检查 Node.js
check_node() {
    if ! command -v node &> /dev/null; then
        echo -e "${RED}✗ Node.js 未安装${NC}"
        echo -e "${YELLOW}请先安装 Node.js 18+${NC}"
        exit 1
    fi
}

# 检查依赖
check_deps() {
    local target=$1
    if [ ! -d "$PROJECT_DIR/${target}/node_modules" ]; then
        echo -e "${YELLOW}⚠ ${target} 依赖未安装${NC}"
        echo -e "${YELLOW}  正在安装依赖...${NC}"
        cd "$PROJECT_DIR/${target}" && npm install
    fi
}

# 启动后端
start_backend() {
    echo -e "${CYAN}----------------------------------------${NC}"
    echo -e "${CYAN}  启动后端服务...${NC}"
    echo -e "${CYAN}----------------------------------------${NC}"
    echo ""
    
    cd "$PROJECT_DIR/backend"
    
    # 检查端口
    if lsof -ti:8081 >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠ 端口 8081 已被占用，正在清理...${NC}"
        pkill -f "tsx watch src/index.ts" 2>/dev/null || true
        sleep 1
    fi
    
    # 创建数据目录
    mkdir -p data/backups
    
    # 启动后端 (开发模式)
    echo -e "${GREEN}后端服务地址: http://localhost:8081${NC}"
    echo -e "${GREEN}API 文档: http://localhost:8081/api/health${NC}"
    echo ""
    
    if [ "$MODE" = "production" ]; then
        echo -e "${YELLOW}生产模式: 正在编译...${NC}"
        npx tsc
        node dist/index.js &
        BACKEND_PID=$!
    else
        echo -e "${YELLOW}开发模式: 使用 tsx${NC}"
        npx tsx watch src/index.ts &
        BACKEND_PID=$!
    fi
    
    echo "$BACKEND_PID backend" >> "$PID_FILE"
    
    # 等待后端启动
    echo -e "${YELLOW}等待后端服务启动...${NC}"
    for i in {1..30}; do
        if curl -s "http://localhost:8081/api/health" >/dev/null 2>&1; then
            echo -e "${GREEN}✓ 后端服务已启动${NC}"
            break
        fi
        sleep 1
        if [ $i -eq 30 ]; then
            echo -e "${RED}✗ 后端服务启动超时${NC}"
        fi
    done
}

# 启动前端
start_frontend() {
    echo ""
    echo -e "${MAGENTA}----------------------------------------${NC}"
    echo -e "${MAGENTA}  启动前端服务...${NC}"
    echo -e "${MAGENTA}----------------------------------------${NC}"
    echo ""
    
    cd "$PROJECT_DIR/frontend"
    
    # 检查端口
    if lsof -ti:5174 >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠ 端口 5174 已被占用，正在清理...${NC}"
        pkill -f "vite" 2>/dev/null || true
        sleep 1
    fi
    
    # 启动前端 (开发模式)
    echo -e "${GREEN}前端服务地址: http://localhost:5174${NC}"
    echo ""
    
    if [ "$MODE" = "production" ]; then
        echo -e "${YELLOW}生产模式: 正在构建...${NC}"
        npm run build
        echo -e "${GREEN}前端构建完成: dist/ 目录${NC}"
        echo -e "${YELLOW}提示: 生产模式需要使用 nginx 或其他静态文件服务器${NC}"
    else
        echo -e "${YELLOW}开发模式: 使用 Vite 开发服务器${NC}"
        npm run dev &
        FRONTEND_PID=$!
        echo "$FRONTEND_PID frontend" >> "$PID_FILE"
    fi
}

# 显示访问信息
show_access_info() {
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}  服务已启动成功！${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "${CYAN}访问地址:${NC}"
    echo -e "  前端界面: ${BLUE}http://localhost:5174${NC}"
    echo -e "  后端 API: ${BLUE}http://localhost:8081${NC}"
    echo -e "  健康检查: ${BLUE}http://localhost:8081/api/health${NC}"
    echo ""
    echo -e "${YELLOW}使用说明:${NC}"
    echo "  1. 访问前端界面进行配置"
    echo "  2. 在 '系统配置 > 路径管理' 中添加 Trae 工作区路径"
    echo "  3. 在首页点击 '开始扫描' 解析会话数据"
    echo ""
    echo -e "${RED}按 Ctrl+C 停止所有服务${NC}"
    echo ""
}

# 检查是否已在运行
check_running() {
    if [ -f "$PID_FILE" ]; then
        echo -e "${YELLOW}检测到正在运行的服务:${NC}"
        while read -r pid name; do
            if kill -0 "$pid" 2>/dev/null; then
                echo -e "  ${name} (PID: ${pid})"
            fi
        done < "$PID_FILE"
        echo ""
        read -p "是否停止现有服务并重新启动? (y/n): " restart
        if [ "$restart" != "y" ] && [ "$restart" != "Y" ]; then
            echo -e "${YELLOW}取消启动${NC}"
            exit 0
        fi
        cleanup
    fi
}

# 主流程
main() {
    local target=${1:-"all"}
    MODE=${MODE:-"development"}
    
    echo -e "${BLUE}项目目录: ${PROJECT_DIR}${NC}"
    echo -e "${BLUE}运行模式: ${MODE}${NC}"
    echo ""

    # 检查环境
    check_node
    
    # 检查是否已在运行
    check_running
    
    # 清空 PID 文件
    > "$PID_FILE"
    
    # 根据参数决定启动哪些服务
    case $target in
        backend)
            check_deps "backend"
            start_backend
            ;;
        frontend)
            check_deps "frontend"
            start_frontend
            ;;
        *)
            check_deps "backend"
            check_deps "frontend"
            start_backend
            start_frontend
            ;;
    esac
    
    # 显示访问信息
    if [ "$target" != "backend" ] && [ "$MODE" != "production" ]; then
        show_access_info
    fi
    
    # 等待用户中断
    if [ "$MODE" != "production" ]; then
        echo -e "${YELLOW}服务运行中...${NC}"
        while true; do
            sleep 1
        done
    fi
}

main "$@"
