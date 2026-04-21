# 笔记打卡收集表

前后端分离的全栈应用。同学可提交姓名、学号、附件；管理员可登录后台查看多维表格、筛选、排序、导出。

## 技术栈

- **后端**: Python + FastAPI + SQLAlchemy 2.0 (async) + Alembic + oss2 + bcrypt
- **前端**: React 18 + Vite + Tailwind CSS + ag-Grid + React Router
- **数据库**: PostgreSQL
- **文件存储**: 阿里云 OSS

## 项目结构

```
oss_test/
├── backend/          # FastAPI 后端
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── routers/
│   │   ├── services/
│   │   └── deps.py
│   ├── alembic/
│   ├── scripts/seed_admin.py
│   ├── .env
│   └── pyproject.toml
├── frontend/         # React 前端
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── api/
│   │   └── types/
│   ├── package.json
│   └── vite.config.ts
```

## 部署步骤

### 1. 环境变量

编辑 `backend/.env`：

```env
DATABASE_URL=postgresql+asyncpg://postgres:cb4jj7z8@test-db-postgresql.ns-navv6o2p.svc:5432/postgres
OSS_ACCESS_KEY_ID=navv6o2p
OSS_ACCESS_KEY_SECRET=dtndpkdxhzp678gs
OSS_ENDPOINT=object-storage.objectstorage-system.svc.cluster.local
OSS_BUCKET=你的bucket名称
ADMIN_SESSION_SECRET=随机32位以上字符串
FRONTEND_URL=http://localhost:5173
```

### 2. 启动后端

```bash
cd backend
uv sync
uv run alembic upgrade head
uv run python scripts/seed_admin.py
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

默认管理员账号：`admin` / `admin123`

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev
```

访问 http://localhost:5173

## API 接口

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/api/submissions` | 提交打卡（multipart，含文件） |
| POST | `/api/admin/login` | 管理员登录 |
| POST | `/api/admin/logout` | 管理员登出 |
| GET | `/api/admin/submissions` | 获取提交记录（支持筛选排序分页） |
| DELETE | `/api/admin/submissions/{id}` | 删除记录（同时删OSS文件） |

## 安全

- 管理密码使用 bcrypt 加密存储，非明文
- Session 使用 itsdangerous 签名 cookie
- 管理接口需登录后才能访问
