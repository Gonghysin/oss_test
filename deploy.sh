#!/bin/bash
set -e

# 笔记打卡收集表 - Ubuntu 24 一键部署脚本
# 用法: chmod +x deploy.sh && ./deploy.sh

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo "================================"
echo " 笔记打卡收集表 - 一键部署脚本"
echo "================================"
echo ""

# 检查系统
echo "[1/7] 检查系统环境..."
if ! command -v apt &> /dev/null; then
    echo "错误: 本脚本仅支持 Debian/Ubuntu 系统"
    exit 1
fi

# 安装系统依赖
echo "[2/7] 安装系统依赖 (curl, git, nodejs, npm)..."
sudo apt update -qq
sudo apt install -y -qq curl git nodejs npm

# 安装 uv
echo "[3/7] 安装 uv (Python 包管理器)..."
if ! command -v uv &> /dev/null; then
    curl -LsSf https://astral.sh/uv/install.sh | sh
    export PATH="$HOME/.local/bin:$PATH"
    echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
fi

# 安装后端依赖
echo "[4/7] 安装后端 Python 依赖..."
cd "$BACKEND_DIR"
uv sync

# 安装前端依赖
echo "[5/7] 安装前端 Node 依赖..."
cd "$FRONTEND_DIR"
npm install

# 检查 .env
echo "[6/7] 检查后端配置..."
cd "$BACKEND_DIR"
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo ""
    echo "=========================================="
    echo " 警告: .env 文件已自动创建"
    echo " 请务必编辑 backend/.env 文件"
    echo " 填入真实的 COS_SECRET_ID 和 COS_SECRET_KEY"
    echo "=========================================="
    echo ""
fi

# 初始化管理员
echo "[7/7] 初始化数据库和管理员账号..."
cd "$BACKEND_DIR"
uv run python scripts/seed_admin.py

echo ""
echo "================================"
echo " 部署完成!"
echo "================================"
echo ""
echo "启动命令:"
echo "  后端: cd backend && uv run uvicorn app.main:app --host 0.0.0.0 --port 8000"
echo "  前端: cd frontend && npm run dev"
echo ""
echo "默认管理员: admin / admin123"
echo ""
