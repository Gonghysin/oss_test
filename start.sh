#!/bin/bash
set -e

# 笔记打卡收集表 - 公网服务启动/部署脚本
# 用法: BACKEND_URL=http://api.example.com ./start.sh

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "================================"
echo " 笔记打卡收集表 - 公网部署启动"
echo "================================"
echo ""

# 检查 BACKEND_URL
if [ -z "$BACKEND_URL" ]; then
    echo "错误: 未设置 BACKEND_URL 环境变量"
    echo ""
    echo "用法示例:"
    echo "  BACKEND_URL=http://api.example.com ./start.sh"
    echo ""
    echo "说明:"
    echo "  BACKEND_URL 是你的后端域名（公网可访问）"
    echo "  前端域名映射到 5174 端口"
    echo "  后端域名映射到 8000 端口"
    exit 1
fi

# 检查 .env
if [ ! -f backend/.env ]; then
    echo "错误: backend/.env 不存在"
    echo "请先复制 .env.example 并填入 COS 密钥等配置"
    exit 1
fi

# 安装 pm2（如果不存在）
if ! command -v pm2 &> /dev/null; then
    echo "[1/6] 安装 pm2 进程管理器..."
    if ! command -v npm &> /dev/null; then
        echo "错误: npm 未安装，请先运行 ./deploy.sh 配置环境"
        exit 1
    fi
    sudo npm install -g pm2
fi

# 安装 pm2-logrotate（日志轮转）
if ! pm2 list | grep -q "pm2-logrotate"; then
    echo "[2/6] 安装 pm2-logrotate 日志轮转..."
    pm2 install pm2-logrotate
    pm2 set pm2-logrotate:max_size 100M
    pm2 set pm2-logrotate:retain 10
fi

# 构建前端
echo "[3/6] 构建前端（生产环境）..."
cd frontend
npm install
VITE_API_BASE="$BACKEND_URL" npm run build
cd ..

# 检查后端依赖
echo "[4/6] 检查后端依赖..."
cd backend
uv sync
cd ..

# 初始化数据库（如果不存在）
echo "[5/6] 初始化数据库..."
cd backend
if [ ! -f test.db ]; then
    uv run python scripts/seed_admin.py
    echo "数据库已初始化，默认管理员: admin / admin123"
else
    echo "数据库已存在，跳过初始化"
fi
cd ..

# 创建日志目录
mkdir -p logs

# 启动服务
echo "[6/6] 启动服务..."
pm2 start ecosystem.config.js

echo ""
echo "================================"
echo " 部署完成！"
echo "================================"
echo ""
pm2 status
echo ""
echo "访问地址:"
echo "  前端: http://<前端域名>:5174"
echo "  后端: http://<后端域名>:8000"
echo "  API 文档: http://<后端域名>:8000/docs"
echo ""
echo "运维命令:"
echo "  ./status.sh   查看服务状态"
echo "  ./logs.sh     实时查看日志"
echo "  ./stop.sh     停止服务"
echo "  ./restart.sh  重启服务"
echo "  ./update.sh   拉取代码更新并重启"
echo ""
