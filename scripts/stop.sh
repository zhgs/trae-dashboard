#!/bin/bash

# ============================================================
# Trae Dashboard - 服务停止脚本
# ============================================================
# 用法: ./scripts/stop.sh
# ============================================================

set +e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/.running_pids"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Trae Dashboard - 停止脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# 停止记录在 PID 文件中的进程
stop_pid_file() {
    if [ -f "$PID_FILE" ]; then
        echo -e "${YELLOW}停止记录的服务...${NC}"
        while read -r pid name; do
            if [ -z "$pid" ]; then
                continue
            fi
            if kill -0 "$pid" 2>/dev/null; then
                echo -e "${YELLOW}停止 ${name} (PID: ${pid})...${NC}"
                kill "$pid" 2>/dev/null || true
                # 等待进程结束
                for i in {1..5}; do
                    if ! kill -0 "$pid" 2>/dev/null; then
                        echo -e "${GREEN}✓ ${name} 已停止${NC}"
                        break
                    fi
                    sleep 1
                    if [ $i -eq 5 ]; then
                        echo -e "${YELLOW}强制停止 ${name}...${NC}"
                        kill -9 "$pid" 2>/dev/null || true
                    fi
                done
            fi
        done < "$PID_FILE"
        rm -f "$PID_FILE"
    else
        echo -e "${YELLOW}未找到运行中的服务记录${NC}"
    fi
}

# 按端口停止进程
stop_by_port() {
    local port=$1
    local name=$2
    
    pids=$(lsof -ti:$port 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo -e "${YELLOW}停止端口 ${port} 上的 ${name} 进程...${NC}"
        kill $pids 2>/dev/null || true
        
        # 等待进程结束
        sleep 1
        pids_remaining=$(lsof -ti:$port 2>/dev/null || true)
        if [ -n "$pids_remaining" ]; then
            echo -e "${YELLOW}强制停止...${NC}"
            kill -9 $pids_remaining 2>/dev/null || true
        fi
        echo -e "${GREEN}✓ 端口 ${port} 已释放${NC}"
    fi
}

# 按进程名停止
stop_by_name() {
    local pattern=$1
    local name=$2
    
    pids=$(pgrep -f "$pattern" 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo -e "${YELLOW}停止 ${name} 进程...${NC}"
        kill $pids 2>/dev/null || true
        sleep 1
        echo -e "${GREEN}✓ ${name} 已停止${NC}"
    fi
}

# 主流程
main() {
    echo -e "${BLUE}项目目录: ${PROJECT_DIR}${NC}"
    echo ""

    # 停止 PID 文件中的进程
    stop_pid_file
    
    echo ""
    echo -e "${YELLOW}检查并清理残留进程...${NC}"
    
    # 停止后端 (端口 8081)
    stop_by_port 8081 "后端"
    
    # 停止前端 (端口 5174)
    stop_by_port 5174 "前端"
    
    # 停止 tsx 进程
    stop_by_name "tsx watch" "tsx"
    
    # 停止 vite 进程
    stop_by_name "vite" "Vite"
    
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}  所有服务已停止${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
}

main "$@"
