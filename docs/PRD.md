# LittleSay — 聚合搜索小说 Web 应用
## 需求与技术方案文档

**项目代号：** LittleSay
**文档版本：** v1.0
**创建日期：** 2026-03-27
**项目路径：** `D:\WEB_FILES\cc\littleSay`

---

## 一、产品概述

LittleSay 是一款面向移动端的聚合小说搜索阅读 Web 应用。用户可通过统一入口搜索来自多个小说平台的作品，在同一界面内完成搜索、浏览详情、阅读章节、管理书架等操作，无需在多个平台间切换。

### 核心价值

- **聚合搜索**：一次搜索，多平台结果汇总，自动去重合并
- **无缝阅读**：支持多数据源切换，章节内容自动抓取与缓存
- **移动优先**：专为手机端设计，操作流畅，体验接近原生 App

---

## 二、功能需求

### 2.1 功能清单

| 模块 | 功能点 | 优先级 |
|------|--------|--------|
| 搜索 | 关键词聚合搜索（书名/作者） | P0 |
| 搜索 | 多源并发搜索、结果去重合并 | P0 |
| 搜索 | 搜索历史记录（本地存储） | P1 |
| 搜索 | 搜索结果过滤/排序（来源、更新时间） | P2 |
| 书籍详情 | 书籍基本信息（封面、作者、分类、简介、状态） | P0 |
| 书籍详情 | 多源章节列表聚合展示 | P0 |
| 书籍详情 | 数据源切换（同一本书不同来源） | P1 |
| 章节阅读 | 章节正文展示 | P0 |
| 章节阅读 | 上一章/下一章翻页 | P0 |
| 章节阅读 | 阅读设置（字体大小、背景色、行间距） | P1 |
| 章节阅读 | 阅读进度记忆（自动记录上次读到的章节） | P1 |
| 章节阅读 | 目录快速跳转（底部抽屉） | P1 |
| 书架 | 收藏/取消收藏书籍 | P1 |
| 书架 | 展示收藏列表（含最新章节、阅读进度） | P1 |
| 书架 | 检测书籍是否有新章节更新 | P2 |

### 2.2 用户体验设计要点（Mobile First）

**页面导航结构 — 底部 Tab Bar：**

```
[首页/搜索]  [书架]  [我的]
```

**搜索页：**
- 顶部固定搜索栏，进入页面自动获取焦点
- 搜索结果以卡片列表呈现，支持无限滚动加载
- 卡片展示：封面缩略图、书名、作者、来源标签、最新章节
- 搜索加载中显示骨架屏（Skeleton）占位
- 支持下拉刷新

**书籍详情页：**
- 顶部大图（书封）+ 书名/作者渐变遮罩
- 简介默认折叠，点击展开
- 章节列表支持正序/倒序切换
- 「立即阅读」按钮固定在底部安全区上方

**章节阅读页：**
- 全屏沉浸式阅读，隐藏系统状态栏干扰
- 点击屏幕中央区域呼出/收起控制栏
- 底部进度条显示当前章节位置
- 翻页方式：点击左/右边缘区域
- 字体大小 14px ~ 22px 可调节（步进 2px）
- 背景色预设：白天 / 护眼绿 / 夜间黑

**通用体验规范：**
- 所有列表页支持下拉刷新
- 网络请求失败显示友好错误页，提供重试按钮
- iOS Safe Area 适配（`env(safe-area-inset-bottom)`）
- 图片懒加载，避免首屏卡顿

---

## 三、数据流向

```
用户发起搜索
    │
    ▼
Vue3 前端（Pinia 状态管理）
    │  Axios HTTP 请求
    ▼
Node.js 后端 API（GET /api/search?q=xxx）
    │
    ├─── 检查 Redis 缓存（key: search:{keyword}:{page}）
    │         │ 命中 ──────────────────► 直接返回缓存结果
    │         │ 未命中
    │         ▼
    ├─── 并发请求多个爬虫适配器
    │    （Source A / Source B / Source C）
    │         │
    │         ▼
    │    聚合去重（按书名标准化+作者名归并）
    │         │
    │         ▼
    ├─── 写入 Redis 缓存（TTL: 10分钟）
    │         │
    ▼         ▼
    返回统一格式 JSON 给前端

用户收藏书籍
    │
    ▼
前端 → POST /api/shelf → SQLite（持久化书架数据）

用户阅读章节
    │
    ▼
前端 → GET /api/chapter/:id → Redis缓存（TTL: 2h）→ 爬虫抓取 → 缓存 → 返回正文
    │
    └─ 同时 PATCH /api/progress（记录阅读进度到 SQLite）
```

---

## 四、后端与数据库必要性分析

### 4.1 为什么必须有后端

纯前端方案不可行，后端是必须的：

| 问题 | 说明 | 纯前端能否解决 |
|------|------|----------------|
| **CORS 跨域** | 小说网站不会为陌生域名设置 CORS 响应头，浏览器直接阻止跨域请求 | 不能 |
| **服务端爬虫** | 抓取 HTML 页面需要 Node.js 环境（cheerio 解析），浏览器无法执行 | 不能 |
| **反爬规避** | 需设置 User-Agent、Cookie 等，浏览器端会暴露真实客户端信息 | 不能 |
| **结果聚合** | 多源并发请求+去重合并逻辑放前端会向目标站发出大量直接请求 | 不建议 |
| **缓存加速** | Redis/内存缓存只能在服务端实现，避免重复爬取消耗目标站资源 | 不能 |
| **数据持久化** | 书架、进度若存 localStorage 则换设备全部丢失 | 有限制 |

### 4.2 后端技术选型：Fastify + TypeScript

**推荐 Fastify 而非 Express 的理由：**

1. **高性能**：benchmark 吞吐量约为 Express 的 2~3 倍，爬虫并发场景下优势明显
2. **原生 async/await**：爬虫抓取全程异步，代码简洁无 callback hell
3. **JSON Schema 校验**：原生集成 Ajv，接口参数校验开箱即用，无需额外中间件
4. **TypeScript 全栈统一**：前后端同语言，共享 `types/` 目录下的接口类型定义
5. **插件生态完善**：`@fastify/cors`、`@fastify/redis`、`@fastify/rate-limit` 均有官方支持

### 4.3 数据库方案：Redis + SQLite 双层存储

#### Redis（缓存层）

| 缓存场景 | Key 设计 | TTL |
|----------|----------|-----|
| 搜索结果 | `search:{keyword}:{page}` | 10 分钟 |
| 书籍详情 | `book:{sourceId}:{bookId}` | 30 分钟 |
| 章节正文 | `chapter:{sourceId}:{chapterId}` | 2 小时 |
| 章节目录 | `toc:{sourceId}:{bookId}` | 30 分钟 |

开发环境可用 `ioredis-mock` 替代真实 Redis，降低本地依赖。

#### SQLite（持久化层）

使用 **better-sqlite3**（同步 API，零部署成本，单文件存储）持久化：
- 书架（收藏）数据
- 阅读进度（章节 + 滚动位置）
- 搜索历史
- 数据源配置（支持动态启停）

---

## 五、完整技术栈

```
┌────────────────────────────────────────────────────────────┐
│                      前端（frontend/）                      │
│  Vue 3 (Composition API) + TypeScript                       │
│  Vite 5（构建工具）                                          │
│  Vue Router 4（路由管理）                                    │
│  Pinia（全局状态管理）                                       │
│  Vant 4（移动端 UI 组件库）                                  │
│  Axios（HTTP 客户端）                                        │
│  VueUse（Composition 工具函数集）                            │
│  unplugin-auto-import + unplugin-vue-components（按需引入）  │
└────────────────────────────────────────────────────────────┘
                          │ HTTP/JSON
┌────────────────────────────────────────────────────────────┐
│                      后端（backend/）                        │
│  Node.js 20 LTS + TypeScript                                │
│  Fastify 4（Web 框架）                                       │
│  @fastify/cors / @fastify/rate-limit / @fastify/helmet      │
│  cheerio（HTML 解析，静态页面爬虫）                          │
│  got（HTTP 请求，Node.js 原生 ESM 友好）                     │
│  ioredis（Redis 客户端）                                     │
│  better-sqlite3（SQLite 同步客户端）                         │
│  zod（运行时数据校验 + 类型推断）                            │
│  pino（高性能结构化日志）                                    │
│  tsup（TypeScript 打包，生产构建）                           │
└────────────────────────────────────────────────────────────┘
          │                              │
┌─────────────────┐          ┌───────────────────────────┐
│    Redis 7      │          │  SQLite（data/app.db）     │
│   （缓存层）    │          │    （持久化层）             │
└─────────────────┘          └───────────────────────────┘
                          │
┌────────────────────────────────────────────────────────────┐
│               数据源适配器（backend/src/scrapers/）          │
│  实现统一 ISourceAdapter 接口的各平台爬虫适配器              │
└────────────────────────────────────────────────────────────┘
```

---

## 六、项目目录结构

### 顶层结构

```
D:\WEB_FILES\cc\littleSay\
├── frontend/               # Vue3 前端应用
├── backend/                # Fastify 后端服务
├── types/                  # 前后端共享 TypeScript 类型
├── docs/                   # 项目文档
│   ├── PRD.md              # 本文件
│   └── API.md              # 接口文档（可选，由本文档 API 章节生成）
├── .gitignore
├── .editorconfig
├── CLAUDE.md               # 技术规范（Claude Code 指导文件）
├── README.md               # 项目简介与快速启动
└── docker-compose.yml      # Redis + 后端容器化（生产部署）
```

### 前端目录结构

```
frontend/
├── public/
│   └── favicon.ico
├── src/
│   ├── main.ts                    # 应用入口
│   ├── App.vue
│   ├── assets/
│   │   └── styles/
│   │       ├── index.css          # 全局样式（CSS 变量、reset）
│   │       └── themes.css         # 阅读器主题变量
│   ├── router/
│   │   └── index.ts               # 路由配置
│   ├── stores/                    # Pinia stores
│   │   ├── search.ts
│   │   ├── shelf.ts
│   │   ├── reader.ts              # 阅读器设置
│   │   └── progress.ts            # 阅读进度
│   ├── api/                       # API 请求封装
│   │   ├── http.ts                # Axios 实例配置
│   │   ├── search.ts
│   │   ├── book.ts
│   │   ├── chapter.ts
│   │   └── shelf.ts
│   ├── views/                     # 页面级组件
│   │   ├── HomeView.vue           # 首页（搜索入口）
│   │   ├── SearchView.vue         # 搜索结果页
│   │   ├── BookDetailView.vue     # 书籍详情页
│   │   ├── ChapterView.vue        # 章节阅读页
│   │   ├── ShelfView.vue          # 书架页
│   │   └── SettingsView.vue       # 设置页
│   ├── components/                # 通用组件
│   │   ├── common/
│   │   │   ├── BottomTabBar.vue
│   │   │   ├── BookCard.vue
│   │   │   ├── SkeletonList.vue
│   │   │   └── ErrorState.vue
│   │   ├── search/
│   │   │   ├── SearchBar.vue
│   │   │   └── SearchHistory.vue
│   │   ├── reader/
│   │   │   ├── ReaderToolbar.vue
│   │   │   ├── ReaderSettings.vue
│   │   │   └── ChapterToc.vue
│   │   └── shelf/
│   │       └── ShelfItem.vue
│   ├── composables/
│   │   ├── useInfiniteScroll.ts
│   │   └── useLocalStorage.ts
│   └── utils/
│       ├── storage.ts
│       └── format.ts
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### 后端目录结构

```
backend/
├── src/
│   ├── app.ts                     # Fastify 实例注册插件
│   ├── server.ts                  # 启动入口（监听端口）
│   ├── config/
│   │   └── index.ts               # 环境变量统一读取
│   ├── plugins/
│   │   ├── redis.ts
│   │   ├── sqlite.ts
│   │   └── cors.ts
│   ├── routes/
│   │   ├── search.ts              # GET /api/search
│   │   ├── book.ts                # GET /api/book/:sourceId/:bookId
│   │   ├── chapter.ts             # GET /api/chapter/:sourceId/:chapterId
│   │   ├── toc.ts                 # GET /api/toc/:sourceId/:bookId
│   │   ├── shelf.ts               # CRUD /api/shelf
│   │   └── progress.ts            # PATCH/GET /api/progress
│   ├── services/
│   │   ├── searchService.ts       # 聚合搜索核心逻辑
│   │   ├── bookService.ts
│   │   ├── chapterService.ts
│   │   └── shelfService.ts
│   ├── scrapers/
│   │   ├── base/
│   │   │   └── ISourceAdapter.ts  # 适配器接口
│   │   ├── sources/
│   │   │   ├── source1.ts         # 数据源 A
│   │   │   └── source2.ts         # 数据源 B
│   │   └── registry.ts            # 适配器注册表
│   ├── cache/
│   │   └── cacheHelper.ts         # Redis 缓存封装
│   └── db/
│       ├── schema.ts              # 建表语句
│       └── repositories/
│           ├── shelfRepo.ts
│           └── progressRepo.ts
├── data/
│   └── app.db                     # SQLite 数据库文件
├── .env.example
├── tsconfig.json
└── package.json
```

### 共享类型目录

```
types/
├── book.ts           # Book, BookDetail 类型
├── chapter.ts        # Chapter, ChapterContent 类型
├── search.ts         # SearchResult, SearchParams 类型
├── shelf.ts          # ShelfItem 类型
├── progress.ts       # ReadingProgress 类型
└── api.ts            # 统一 API 响应格式 ApiResponse<T>
```

---

## 七、API 设计

### 7.1 统一响应格式

```typescript
interface ApiResponse<T> {
  code: number;        // 0 成功，非0 失败
  message: string;
  data: T;
  timestamp: number;
}

interface PageData<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
```

### 7.2 搜索接口

```
GET /api/search
Query: q(string,required) page(number,default=1) pageSize(number,default=20) sources(string,可选,逗号分隔)
Response: ApiResponse<PageData<SearchBookItem>>

SearchBookItem {
  id:            string   // 格式: {sourceId}_{originalId}
  sourceId:      string
  sourceName:    string
  title:         string
  author:        string
  cover:         string   // 封面图 URL（经后端代理）
  category:      string
  status:        "ongoing" | "completed" | "unknown"
  latestChapter: string
  updatedAt:     string
  wordCount:     number   // -1 表示未知
}
```

### 7.3 书籍详情接口

```
GET /api/book/:sourceId/:bookId
Response: ApiResponse<BookDetail>

BookDetail {
  ...SearchBookItem基础字段
  description:      string
  chapterCount:     number
  alternateSources: { sourceId: string; sourceName: string; bookId: string }[]
}
```

### 7.4 章节目录接口

```
GET /api/toc/:sourceId/:bookId
Query: order("asc"|"desc", default="asc")
Response: ApiResponse<TocData>

TocData {
  chapters: ChapterItem[]
}

ChapterItem {
  id:     string
  title:  string
  index:  number
  isVip:  boolean
}
```

### 7.5 章节内容接口

```
GET /api/chapter/:sourceId/:chapterId
Query: bookId(string,required)
Response: ApiResponse<ChapterContent>

ChapterContent {
  id:          string
  title:       string
  content:     string   // 纯文本，段落以 \n\n 分隔
  index:       number
  prevChapter: { id: string; title: string } | null
  nextChapter: { id: string; title: string } | null
  wordCount:   number
}
```

### 7.6 书架接口

```
GET    /api/shelf                         获取书架列表
POST   /api/shelf                         添加收藏
DELETE /api/shelf/:sourceId/:bookId       移除收藏
GET    /api/shelf/check/:sourceId/:bookId 检查是否已收藏
```

### 7.7 阅读进度接口

```
PATCH /api/progress
Body: { sourceId, bookId, chapterId, chapterTitle, chapterIndex, scrollPercent }

GET /api/progress/:sourceId/:bookId
Response: ApiResponse<ReadingProgress>
```

### 7.8 图片代理接口

```
GET /api/proxy/image
Query: url(string,required) — 原始图片 URL（Base64 编码）
说明: 解决封面图防盗链问题，后端请求并转发图片流
```

---

## 八、数据模型

### 8.1 SQLite 表结构

```sql
-- 书架表
CREATE TABLE shelf (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id      TEXT NOT NULL,
  book_id        TEXT NOT NULL,
  title          TEXT NOT NULL,
  author         TEXT NOT NULL,
  cover          TEXT,
  latest_chapter TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(source_id, book_id)
);

-- 阅读进度表
CREATE TABLE reading_progress (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id       TEXT NOT NULL,
  book_id         TEXT NOT NULL,
  chapter_id      TEXT NOT NULL,
  chapter_title   TEXT NOT NULL,
  chapter_index   INTEGER NOT NULL DEFAULT 0,
  scroll_percent  REAL NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(source_id, book_id)
);

-- 搜索历史表
CREATE TABLE search_history (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  keyword      TEXT NOT NULL UNIQUE,
  search_count INTEGER NOT NULL DEFAULT 1,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 数据源配置表
CREATE TABLE source_config (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id  TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  base_url   TEXT NOT NULL,
  enabled    INTEGER NOT NULL DEFAULT 1,
  priority   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 8.2 爬虫适配器接口（TypeScript）

```typescript
// backend/src/scrapers/base/ISourceAdapter.ts
interface ISourceAdapter {
  readonly sourceId: string;
  readonly sourceName: string;

  search(keyword: string, page: number): Promise<SearchBookItem[]>;
  getBookDetail(bookId: string): Promise<BookDetail>;
  getTableOfContents(bookId: string): Promise<ChapterItem[]>;
  getChapterContent(chapterId: string, bookId: string): Promise<ChapterContent>;
}
```

### 8.3 前端 Pinia Store 结构

```typescript
// stores/search.ts
interface SearchState {
  keyword: string;
  results: SearchBookItem[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  history: string[];
}

// stores/shelf.ts
interface ShelfState {
  items: ShelfItem[];
  loading: boolean;
  shelfIds: Set<string>;  // key: `${sourceId}_${bookId}`
}

// stores/reader.ts
interface ReaderState {
  fontSize: number;   // 14~22，default: 16
  lineHeight: number; // 1.5~2.5，default: 1.8
  theme: 'white' | 'green' | 'dark';
}

// stores/progress.ts
interface ProgressState {
  progressMap: Record<string, ReadingProgress>; // key: `${sourceId}_${bookId}`
}
```

---

## 九、开发阶段规划

| Phase | 内容 | 预计时间 |
|-------|------|----------|
| Phase 1 | 项目脚手架、前后端初始化、联调链路验证 | 第 1~2 天 |
| Phase 2 | 爬虫适配器开发（≥2 个数据源，含单测） | 第 3~5 天 |
| Phase 3 | 后端 API 完整实现（Redis + SQLite 接入） | 第 6~8 天 |
| Phase 4 | 前端核心页面（搜索、详情、阅读器） | 第 9~13 天 |
| Phase 5 | 书架功能 + 体验打磨（骨架屏、错误处理、Safe Area） | 第 14~16 天 |
| Phase 6 | 测试、构建优化、容器化部署 | 第 17~18 天 |

### Phase 2 去重策略说明

以「书名标准化（去空格、全角转半角、统一小写）+ 作者名」作为 fingerprint 进行归并。同一 fingerprint 的多来源结果合并为一条，保留 `alternateSources` 字段供用户切换数据源。

---

## 十、关键技术决策摘要

| 决策点 | 选择 | 核心理由 |
|--------|------|----------|
| 是否需要后端 | 必须有 | CORS、爬虫、缓存无法在纯前端实现 |
| 后端框架 | Fastify + TypeScript | 高性能、类型安全、与前端同语言 |
| 缓存 | Redis（ioredis） | 搜索/章节 TTL 控制，避免重复爬取 |
| 持久化 | SQLite（better-sqlite3） | 零部署成本，单文件，适合中小项目 |
| 前端 UI | Vant 4 | 专为移动端设计，Vue3 深度集成 |
| 爬虫方案 | cheerio + got | 大多数小说站静态渲染，轻量高效 |
| 数据源扩展 | ISourceAdapter 接口 + 注册表模式 | 增删数据源只需一个文件，无侵入性 |
| 类型共享 | 独立 types/ 目录 | 接口变更时一处修改，前后端同步报错 |
| 图片代理 | 后端 /api/proxy/image | 解决封面图防盗链，统一图片域名 |
