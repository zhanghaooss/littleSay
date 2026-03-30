# LittleSay — 聚合小说搜索阅读

一款移动端优先的聚合小说搜索 Web 应用，一次搜索汇聚多平台结果。

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Vue 3 + TypeScript + Vant 4 + Pinia + Vite |
| 后端 | Node.js + Fastify + TypeScript |
| 缓存 | Redis |
| 数据库 | SQLite |
| 爬虫 | cheerio + got |

## 快速启动

### 前置依赖

- Node.js 20 LTS
- Redis 7（本地或 Docker）

### 1. 启动 Redis

```bash
# 使用 Docker
docker run -d -p 6379:6379 redis:7-alpine

# 或本地安装后直接启动
redis-server
```

### 2. 启动后端

```bash
cd backend
cp .env.example .env   # 按需修改配置
npm install
npm run dev            # 监听 http://localhost:3000
```

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev            # 监听 http://localhost:5173
```

前端开发服务器已配置 `/api` 代理到后端 `3000` 端口。

## 项目文档

- 需求与技术方案：[docs/PRD.md](./docs/PRD.md)
- 技术规范（AI 开发指引）：[CLAUDE.md](./CLAUDE.md)

## 架构概览

```
浏览器（Vue3 移动端）
       │
       │ HTTP /api/*
       ▼
  Fastify 后端
       │
  ┌────┴─────┐
  │          │
Redis      SQLite
（缓存）   （书架/进度）
  │
  ▼
各小说网站（cheerio 抓取）
```
