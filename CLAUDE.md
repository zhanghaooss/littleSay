# CLAUDE.md — LittleSay 技术规范

本文件是 Claude Code 的项目上下文文件，记录开发规范、命令和约定。所有 AI 辅助开发均应遵守本文件内容。

---

## 项目概述

**LittleSay** 是一个聚合小说搜索阅读 Web 应用，移动端优先。

- 前端：Vue 3 + TypeScript + Vant 4，运行在 `frontend/`
- 后端：Node.js + Fastify + TypeScript，运行在 `backend/`
- 缓存：Redis（ioredis）
- 持久化：SQLite（better-sqlite3）
- 共享类型：`types/` 目录，前后端共同引用

详细需求与技术方案见 `docs/PRD.md`。

---

## 目录结构

```
littleSay/
├── frontend/        # Vue3 前端
├── backend/         # Fastify 后端
├── types/           # 前后端共享 TypeScript 类型（唯一来源）
├── docs/            # 项目文档
├── CLAUDE.md        # 本文件（技术规范）
└── README.md        # 项目简介与启动指南
```

---

## 开发命令

### 前端（frontend/）

```bash
npm run dev        # 开发服务器，端口 5173
npm run build      # 生产构建，输出 dist/
npm run preview    # 预览生产构建
npm run lint       # ESLint 检查
npm run typecheck  # TypeScript 类型检查
```

### 后端（backend/）

```bash
npm run dev        # 开发服务器（tsx watch），端口 3000
npm run build      # 生产构建（tsup），输出 dist/
npm run start      # 启动生产构建
npm run lint       # ESLint 检查
npm run typecheck  # TypeScript 类型检查
```

### 开发代理配置（vite.config.ts）

```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    }
  }
}
```

---

## 前端规范

### Vue3 组件

- **必须使用** `<script setup lang="ts">` + Composition API，禁止 Options API
- 组件文件名使用 **PascalCase**（如 `BookCard.vue`、`ReaderToolbar.vue`）
- 页面级组件放 `views/`，可复用组件放 `components/`
- 组件内 props 必须用 TypeScript 类型定义：

```typescript
const props = defineProps<{
  title: string
  cover?: string
}>()
```

### TypeScript 规范

- 启用严格模式（`tsconfig.json` 中 `"strict": true`）
- **禁止使用 `any`**，使用 `unknown` + 类型收窄代替
- 类型定义优先从 `types/` 目录引用，避免在组件内重复定义接口
- 使用 `import type` 导入纯类型

```typescript
import type { SearchBookItem } from '../../types/search'
```

### Pinia Store 规范

- 每个 Store 单独一个文件，命名格式：`use{Feature}Store`
- 使用 `defineStore` 的 **Setup Store** 写法（函数形式）
- Store 文件放 `src/stores/` 目录

```typescript
// stores/search.ts
export const useSearchStore = defineStore('search', () => {
  const results = ref<SearchBookItem[]>([])
  // ...
  return { results }
})
```

### Vant 4 移动端组件

- 通过 `unplugin-vue-components` 按需自动引入，**禁止全量引入**
- 使用 Vant 提供的组件优先，不要自行实现已有功能（列表、弹层、表单等）
- 主题定制通过 CSS 变量覆盖，不要修改 Vant 源码

### 移动端适配规范

- 使用 `postcss-px-to-viewport` 将 px 转换为 vw，设计稿基准宽度 375px
- 所有可点击元素最小尺寸 **44px × 44px**（符合 iOS/Android 手指点击区域规范）
- iOS Safe Area 适配：

```css
/* 底部内容区 */
padding-bottom: env(safe-area-inset-bottom);

/* 底部固定定位元素 */
bottom: env(safe-area-inset-bottom);
```

- 阅读器页面隐藏地址栏：使用 `100dvh` 代替 `100vh`

### API 请求规范

- 所有请求通过 `src/api/http.ts` 中的 Axios 实例发出，不要直接使用 `fetch` 或裸 `axios`
- API 方法按模块拆分到 `src/api/` 目录下对应文件
- 请求错误统一在 Axios 拦截器处理，组件层只处理业务逻辑错误

---

## 后端规范

### Fastify 应用结构

- 所有插件在 `src/app.ts` 中注册，`src/server.ts` 仅负责监听端口
- 插件注册顺序：`helmet` → `cors` → `rate-limit` → `redis` → `sqlite` → routes
- 每个路由模块用 `fastify.register()` 注册，加前缀 `/api`

```typescript
// app.ts
await app.register(import('./routes/search'), { prefix: '/api' })
```

### 路由与控制器规范

- 路由文件只做参数校验和调用 Service，不写业务逻辑
- 业务逻辑放 `services/` 目录，数据库操作放 `db/repositories/`
- 参数校验使用 Fastify 的 JSON Schema 或 zod（二选一，项目内统一）

### 错误处理规范

所有接口统一返回以下格式，禁止直接抛出非结构化错误：

```typescript
// 成功响应
{ code: 0, message: 'ok', data: T, timestamp: Date.now() }

// 失败响应
{ code: 错误码, message: '错误描述', data: null, timestamp: Date.now() }
```

常用错误码：

| 错误码 | 含义 |
|--------|------|
| 0 | 成功 |
| 400 | 参数错误 |
| 404 | 资源不存在 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |
| 502 | 数据源抓取失败 |

### Redis 缓存 Key 命名规范

格式：`{模块}:{标识符}:{可选子标识}`，全部小写，冒号分隔。

```
search:{keyword}:{page}          搜索结果缓存
book:{sourceId}:{bookId}         书籍详情缓存
toc:{sourceId}:{bookId}          章节目录缓存
chapter:{sourceId}:{chapterId}   章节正文缓存
```

- 禁止使用空格，特殊字符需 URL encode
- 每个 key 必须设置 TTL，禁止永久缓存

### 环境变量规范

所有配置通过环境变量注入，在 `src/config/index.ts` 统一读取和校验：

```
PORT=3000
REDIS_URL=redis://localhost:6379
SQLITE_PATH=./data/app.db
NODE_ENV=development
```

项目根目录提供 `.env.example` 模板，**禁止将 `.env` 提交到 git**。

---

## 爬虫适配器规范

### ISourceAdapter 接口

所有数据源适配器**必须实现** `ISourceAdapter` 接口：

```typescript
// backend/src/scrapers/base/ISourceAdapter.ts
interface ISourceAdapter {
  readonly sourceId: string;    // 唯一标识，如 "biquge"
  readonly sourceName: string;  // 展示名，如 "笔趣阁"

  search(keyword: string, page: number): Promise<SearchBookItem[]>;
  getBookDetail(bookId: string): Promise<BookDetail>;
  getTableOfContents(bookId: string): Promise<ChapterItem[]>;
  getChapterContent(chapterId: string, bookId: string): Promise<ChapterContent>;
}
```

### 注册数据源

在 `backend/src/scrapers/registry.ts` 中注册，**不要修改其他文件**：

```typescript
import { Source1Adapter } from './sources/source1'
import { Source2Adapter } from './sources/source2'

export const adapterRegistry = new Map<string, ISourceAdapter>([
  ['source1', new Source1Adapter()],
  ['source2', new Source2Adapter()],
])
```

### 爬虫开发规范

- 使用 `got` 发起 HTTP 请求，设置合理的 `timeout`（建议 10s）和 `User-Agent`
- 使用 `cheerio` 解析静态 HTML，选择器尽量使用稳定的 `id` 或语义化选择器
- 单个适配器的任何方法抛出异常时，捕获后记录日志，向上抛出统一的 `ScraperError`
- 新增适配器需附带单元测试（vitest），mock `got` 的 HTTP 响应

---

## 数据库规范

### SQLite 规范

- 表名、列名使用 **snake_case**
- 使用 `better-sqlite3` 的**同步 API**，禁止混用异步操作
- 所有数据库操作封装在 `db/repositories/` 中，禁止在 routes/services 中直接执行 SQL
- 表结构变更通过 `db/migrations/` 目录下的有序迁移脚本管理（命名：`001_init.sql`、`002_add_column.sql`）

### 数据库文件位置

```
backend/data/app.db   # SQLite 数据库文件，加入 .gitignore
```

---

## 代码风格

### ESLint + Prettier

- 项目使用 ESLint + Prettier，**提交前必须通过 lint 检查**
- 前端：`eslint-plugin-vue` + `@typescript-eslint`
- 后端：`@typescript-eslint`
- 缩进：2 空格，不使用 Tab
- 字符串：单引号
- 末尾分号：不加（Prettier 配置 `semi: false`）
- 行尾：LF（Unix 换行）

### 命名约定

| 类型 | 规范 | 示例 |
|------|------|------|
| Vue 组件文件 | PascalCase | `BookCard.vue` |
| TypeScript 文件 | camelCase | `searchService.ts` |
| 接口（Interface） | PascalCase + I 前缀（可选） | `ISourceAdapter` |
| 类型别名 | PascalCase | `SearchBookItem` |
| 变量/函数 | camelCase | `useSearchStore` |
| 常量 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| CSS 类名 | kebab-case | `book-card__title` |

---

## 共享类型使用规范

- `types/` 目录是前后端接口契约的**唯一来源**
- 前端通过 tsconfig paths 引用：`@types/book` → `../../types/book`
- 后端同理，通过 tsconfig paths 映射
- **禁止**在前端或后端内部重复定义已在 `types/` 中存在的类型
- 修改 `types/` 中的类型后，必须同步检查前后端所有引用处是否报错

---

## 安全规范

- **禁止**在响应中暴露内部错误堆栈（生产环境）
- 后端启用 `@fastify/helmet` 设置安全响应头
- 启用 `@fastify/rate-limit` 限流，防止接口被滥用
- 图片代理接口（`/api/proxy/image`）必须校验 URL 白名单，防止 SSRF 攻击
- 爬虫请求目标域名限制在预配置的白名单内
- **禁止** SQL 拼接，使用 better-sqlite3 的参数绑定（`?` 占位符）

---

## Git 规范

- 提交信息使用英文，格式：`type: description`
  - 类型：`feat`、`fix`、`refactor`、`docs`、`chore`、`test`
  - 示例：`feat: add search history persistence`
- `.gitignore` 必须包含：`node_modules/`、`dist/`、`.env`、`backend/data/*.db`、`frontend/dist/`
- 不提交编译产物（`dist/`）到仓库
