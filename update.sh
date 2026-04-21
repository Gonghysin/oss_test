#!/bin/bash
set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "================================"
echo " 更新并重启服务"
echo "================================"
echo ""

if [ -z "$BACKEND_URL" ]; then
    echo "错误: 未设置 BACKEND_URL 环境变量"
    echo "用法: BACKEND_URL=http://api.example.com ./update.sh"
    exit 1
fi

echo "[1/4] 拉取最新代码..."
git pull origin main

echo "[2/4] 构建前端..."
cd frontend
npm install
VITE_API_BASE="$BACKEND_URL" npm run build
cd ..

echo "[3/4] 更新后端依赖..."
cd backend
uv sync
cd ..

echo "[4/4] 重启服务..."
pm2 restart ecosystem.config.js

echo ""
echo "更新完成！"
pm2 status
