# 宝宝成长记录与规划平台 · 产品设计文档（工程师版 v1）

> 一份私有、可控、跨 18 年的家庭育儿信息系统的完整设计基线。
> **核心原则：简单、干净、可控；数据可迁移且能脱离系统存活，比"大而全""先进"重要一万倍。**

---

## 0. 文档导航

### 目录

| 章节 | 内容 |
|------|------|
| [1. 产品定位与立项理由](#1-产品定位与立项理由) | 为谁做、为什么自建 |
| [2. 功能全景](#2-功能全景) | 核心 / 进阶 / 增强（全部实现） |
| [3. 技术架构](#3-技术架构) | 技术栈、关键取舍、部署形态 |
| [4. 数据库设计](#4-数据库设计) | 表结构、索引约束、ER 关系总览 |
| [5. 对外接口设计](#5-对外接口设计) | API 契约、错误码、四级角色权限、注册审批 |
| [6. 关键流程时序](#6-关键流程时序) | 三条易踩坑链路 |
| [7. 隐私与安全](#7-隐私与安全工程级) | 鉴权、媒体隐私、完整性 |
| [8. 配置与环境管理](#8-配置与环境管理) | 环境变量、密钥、环境差异 |
| [9. 测试策略](#9-测试策略) | 分层测试、关键流程清单、覆盖率 |
| [10. 可观测性与运维](#10-可观测性与运维) | 日志、监控、备份演练、成本 |
| [11. 长期风险与退出策略](#11-长期风险与退出策略) | 一人维护、退出、数据传递 |
| [12. 迭代路线图](#12-迭代路线图) | 带验收标准的迭代口径 |
| [13. 增强功能详述](#13-增强功能详述) | 标签 / 那年今日 / 离线 / CLI / 推送 等（全部实现） |
| [14. 一句话总结](#14-一句话总结) | |

### 名词表

| 名词 | 含义 |
|------|------|
| 时光轴 | 按时间聚合的图文/视频/语音日记流，产品的核心叙事 |
| 里程碑 | 成长大事件（翻身、走路、说话…），按月龄展示 |
| STS | 云存储临时凭证（Security Token Service），用于前端直传 |
| 软删除 | 标记 `deleted_at` 而非物理删除，所有查询默认过滤 |
| 三类时间 | 事件发生时间 `recorded_at` / 记录创建时间 `created_at` / 拍摄时间 `exif_taken_at` |
| 四级角色 | 管理员 admin / 编辑者 editor / 家庭成员 family / 访客 visitor，权限递减 |
| 开放注册 + 审批 | 任何人可提交注册，账号默认 `pending`，须管理员审批通过并赋角色后才可用 |
| Tiptap | 基于 ProseMirror 的 headless 富文本编辑器，日记正文用它 |
| FTS | Postgres 全文检索（`tsvector` + GIN 索引） |
| 记录人 | `created_by`，标记某条内容由哪个账号创建 |
| 退出策略 | 系统死亡时仍能一键导出"脱离本系统也可读"的完整副本 |

---

## 1. 产品定位与立项理由

私有、可控、长周期、可演进的家庭育儿系统。

| 维度 | 说明 |
|------|------|
| 使用人群 | 管理员（你 + 配偶）、编辑者（深度参与记录的家人）、家庭成员（爷爷奶奶等可记日记）、访客（只读）。全部走账号，无免注册入口 |
| 账号体系 | 开放注册 + 邮箱密码登录；新账号默认 `pending`，**经管理员审批并赋角色后生效**；四级角色权限（见 [5.1](#51-鉴权与权限模型)） |
| 终端 | Web 优先 + 移动端 PWA |
| 生命周期 | 至少 3–5 年，目标 18 年；数据可迁移、可导出、可备份 |
| 部署 | 国内云（阿里云 / 腾讯云），国内访问优先 |

### 为什么不用现成 App（立项理由）

亲宝宝、宝宝树、Google Photos、苹果相册都能记录，但都不满足本项目的硬约束：

- **数据主权**：现成 App 数据存在别人服务器，无法整库导出、迁移、备份；公司倒闭或政策变动即失去 18 年记录。
- **无广告 / 无社交诱导**：商业 App 的留存机制（推送、信息流、晒娃社交）与"安静地给家人记录"目标冲突。
- **规划能力缺失**：市面产品都偏被动记录，没有"学习计划 + 任务打卡 + 完成率"这类主动规划。
- **可演进**：自建系统能随孩子成长加功能（如未来"只读终端给孩子看"），现成产品无此自由。

**结论：自建的唯一正当理由是数据主权 + 长期可控。** 这决定了所有技术取舍优先保证"数据可迁移、永不丢失"，而非功能丰富。

---

## 2. 功能全景

> 全部功能均纳入实现，按交付节奏分三层：**① 核心（迭代一~三）② 进阶（迭代四，原"二期"）③ 增强（迭代五，原"演进建议"）**。三层都会落地，仅先后不同。详见 [第 12 章路线图](#12-迭代路线图) 与 [第 13 章](#13-增强功能详述)。

### 2.1 已定功能（必做）

#### 时光轴模块（核心叙事）

| 功能 | 说明 |
|------|------|
| 图文日记 | 富文本（**Tiptap 编辑器**）+ 多图 |
| 短视频 | 支持 mp4，上传后异步转码压缩 |
| 语音记录 | 录音 + 自动转文字（保留原始音频） |
| 按年月日聚合 | 右侧小日历跳转 |
| EXIF 解析 | 照片 / 视频按拍摄时间排序 |

> **设计重点：降低记录门槛是留存生死线。** 育儿记录类产品最大死因是"记着记着就不记了"。记一条日记应尽量少步数，优先支持快速入口（见 PWA 分享入口 / 快捷键）。

#### 里程碑系统

- 预设常见里程碑（翻身、爬、走、说话、如厕等）+ 支持自定义事件
- 每个里程碑可关联 1 个媒体证据
- 按月龄时间线展示（成长大事记）

#### 学习计划系统

结构：

```
阶段计划（如 2–3 岁 · 语言启蒙）
   └── 任务列表
         ├── 任务 A
         ├── 任务 B（打卡 ✅）
         └── 任务 C + 关联视频
```

功能点：计划状态（未开始 / 进行中 / 已结束）、任务（文本说明 / 关联媒体 / 打卡时间）、完成率自动计算、计划复盘笔记。

#### 成长数据看板

- 身高 / 体重 / 头围
- 自动绘制 WHO 生长曲线（叠加标准百分位线）
- 疫苗提醒（手动配置时间 + 提醒周期）

#### 亲友访问（账号制只读）

- 亲友自行注册账号，管理员审批后赋 **访客 visitor** 角色（只读）
- 访客可看时光轴/里程碑/成长，但无任何写入入口
- 统一走账号鉴权，不再使用免注册分享链接（数据更可控、可逐人停用）
- 加锁内容（`unlock_at` 未到）对所有角色不可见

### 2.2 进阶功能（迭代四，原"二期"，全部实现）

- AI 自动生成月报 / 年报（结果缓存进 `reports` 表）
- 每年自动精选照片（基于 `media.exif_taken_at` + 质量启发式）
- 日记 / 照片导出 PDF（可印成书）
- 语音日记转文字 + **全文检索**（Postgres FTS，`diaries.content` 建 GIN 索引）
- **写给未来的信**：可设"可见时间"的内容（如孩子 18 岁才解锁），依赖 `diaries.unlock_at` 字段

### 2.3 增强功能（迭代五，原"演进建议"，全部实现）

- 标签系统（`tags` + `diary_tags`，见 [4.11](#411-tags--diary_tags标签系统)）
- "那年今日"回顾（复用 `recorded_at` 索引）
- 备份可恢复演练（[第 13 章 E](#e-备份可恢复演练迭代三起)）
- PWA 离线草稿箱（弱网先存本地，降低记录门槛）
- 记录人字段（`created_by`，区分谁记的，见 [4.4](#44-diaries)）
- CLI 批量导入历史照片（按文件夹日期 + EXIF）
- 快捷键（`C` 写日记 / `P` 上传照片）
- 每日记录提醒推送
- 只读终端模式（去编辑按钮的纯净时间轴，未来给孩子看）

> 全部细节见 [第 13 章](#13-增强功能详述)。

---

## 3. 技术架构

### 3.1 技术栈

> **架构形态：前后端分离**。前端为纯静态 SPA（构建产物走 CDN / 静态托管），后端为独立 Python 服务，二者通过 REST API（JSON）通信。一人开发，但前后端各自独立部署、独立演进。

**前端**

| 层 | 推荐方案 | 说明 / 备选 |
|----|----------|------------|
| 包管理 | **pnpm** | 磁盘占用低、依赖严格 |
| 构建/框架 | **Vite + React 19** | 纯 SPA（无 SSR）；Vite 启动快、生态成熟 |
| 语言 | **TypeScript（strict）** | 前端类型贯通 |
| 路由 | **React Router** | 客户端路由 |
| 富文本编辑器 | **Tiptap**（`@tiptap/react` + `@tiptap/starter-kit`） | 见 3.6；ProseMirror 内核、headless |
| UI | **Tailwind CSS + shadcn/ui** | |
| 状态/请求 | **TanStack Query** | 服务端状态缓存、请求重试 |

**后端**

| 层 | 推荐方案 | 说明 / 备选 |
|----|----------|------------|
| 语言 | **Python 3.12+** | 类型注解 + Pydantic 全程校验 |
| 包管理 | **uv**（`pyproject.toml`） | 极快；备选 Poetry / pip-tools |
| 框架 | **FastAPI** | async 原生、自动 OpenAPI 文档、Pydantic 校验 |
| ASGI 服务器 | **Uvicorn**（生产配 Gunicorn 多 worker） | |
| ORM | **SQLAlchemy 2.0**（async）+ **Alembic** 迁移 | 见 3.4；备选 SQLModel |
| 数据库 | **PostgreSQL 16+** | 不再用 SQLite 过渡；全文检索用内置 FTS |
| 认证 | **fastapi-users**（邮箱密码 + 开放注册 + 管理员审批 + 四级角色） | 见 3.3；JWT/Cookie 双策略可选 |
| 数据校验 | **Pydantic v2** | 系统边界统一校验，对应 `VALIDATION_ERROR` |

**通用 / 基础设施**

| 层 | 推荐方案 | 说明 / 备选 |
|----|----------|------------|
| 存储 | **阿里云 OSS / 腾讯云 COS 私有桶** | 前端 STS 直传 |
| 视频转码 | OSS 媒体处理 / 云函数 + ffmpeg | 异步队列 |
| 部署 | 国内云服务器（2C2G 起）+ **Docker Compose** | 备选 Sealos / 轻量应用服务器 |
| 反代 / HTTPS | **Caddy** | 自动证书；同源转发 `/api` 到后端、静态资源给前端 |

> **版本锁定原则**：后端用 `uv.lock`、前端用 `pnpm` lockfile 双双锁版本。每年一次依赖体检（见第 11 章）。

### 3.2 为什么后端选 FastAPI（而非 Django / Spring Boot）

这是一个**一人开发、需长期低成本维护**的中小型应用，核心负载是 CRUD + 媒体直传 + 角色鉴权，没有复杂事务或高并发领域建模。选型据此：

- **FastAPI**：async 一等公民（契合文件直传、OSS 回调）、Pydantic 原生校验（正好落地"系统边界校验"原则）、自带 OpenAPI/Swagger 文档、样板代码少、单人迭代快、部署足迹轻。**最契合本项目**。
- 不选 **Django**：自带 ORM/Admin 虽好，但偏重、异步支持是后加的，对"轻 API + 自定义鉴权"略显笨重。
- 不选 **Spring Boot（Java）**：强类型大团队协作、复杂事务、JVM 高并发是它的主场——本项目都用不上，反而要付出更重的样板与内存/启动开销。它是"给一个团队维护多年"准备的，不是"给一个人快速做完还能长期维护"。

> Python 媒体处理生态（Pillow 处理图片/EXIF、ffmpeg 封装）成熟好用，与本项目"照片/视频为主"的数据特征天然契合。

### 3.3 认证方案：fastapi-users

后端鉴权用 **fastapi-users**——开箱即用的用户管理库，原生支持邮箱密码注册/登录、密码哈希、JWT 或 Cookie session 策略，并可自定义用户模型字段，正好覆盖本项目"开放注册 + 密码登录 + 多角色 + 审批状态"的需求。

**本项目的用法**：
- **邮箱密码 + 开放注册**：开启注册端点；新账号落 `status=pending`，**须管理员审批**后才生效（见 [4.12 user](#412-userfastapi-users-管理--角色--审批状态)）。
- **角色与状态**：在用户模型上扩展 `role`（`admin / editor / family / visitor`）与 `status`（`pending / active / disabled`）字段（见 [5.1](#51-鉴权与权限模型)）。**角色与状态判定一律在服务端完成**——通过 FastAPI **依赖注入（`Depends`）** 在每个受保护路由上强制校验，不信任任何前端传入值。
- **密码安全**：fastapi-users 内置密码哈希（Argon2 / bcrypt）。
- **可演进**：后续可加 OAuth、2FA，无需换框架。

> **分离架构下的鉴权要点**：前端 SPA 持有 token（JWT，建议存 httpOnly Cookie 防 XSS 窃取），每次请求携带；后端在路由依赖里校验 `status=active` + 角色。因不再有 Next.js middleware，**CVE-2025-29927（Next.js 中间件绕过）与本架构无关**，鉴权天然集中在后端依赖层，更简单也更不易出错。

### 3.4 为什么砍掉 SQLite

数据模型里有一对多媒体、时间范围查询、全文检索（FTS）。SQLite 迁 Postgres 的成本（schema 重写 + 数据搬运 + 字段语义差异）远大于第一晚多花的几分钟。**全程一种数据库**，全文检索也直接用 Postgres 内置 FTS（`tsvector` + GIN），不引外部搜索引擎。

### 3.5 部署形态

```
docker compose:
  ├── web        (前端 SPA：Vite 构建产物，由 nginx 或 caddy 直接托管静态文件)
  ├── api        (后端：FastAPI + Uvicorn/Gunicorn，多 worker)
  ├── postgres   (持久卷)
  └── caddy      (HTTPS 自动证书 + 反代：/ → web 静态资源；/api → api 服务，同源避免跨域)

媒体 → 阿里云 OSS（不进容器，前端 STS 直传）
```

> **同源部署**：前端与 `/api` 走同一域名（Caddy 反代），免去 CORS 配置、Cookie 可设 `SameSite=Strict`。若前端单独走 CDN 跨域，则后端需显式配置 CORS 白名单 + Cookie `SameSite=None; Secure`。**推荐同源**。

### 3.6 富文本编辑器：Tiptap

图文日记的富文本采用 **Tiptap**（基于 ProseMirror 的 headless 编辑器，`@tiptap/react` + `@tiptap/starter-kit` + `@tiptap/pm`）。

- **存储格式**：日记正文存 **Tiptap JSON**（ProseMirror doc 结构）于 `diaries.content`（建议字段类型 `jsonb`），保留结构、便于未来迁移与重渲染；同时可缓存一份纯文本用于全文检索（见 [4.4](#44-diaries) 的 FTS 说明）。
- **纯 SPA 无 SSR 顾虑**：Vite + React 为客户端渲染，Tiptap 直接 `useEditor` 即可，无需处理服务端水合不匹配问题（这正是放弃 Next.js SSR 后省下的一处复杂度）。
- **扩展**：StarterKit 覆盖段落/标题/加粗/列表等基础；图片采用"占位节点 + OSS 直传后回填签名 URL"，正文里只存 `storage_key` 引用，不存签名 URL（签名会过期）。
- **只读渲染**：分享页 / 只读终端用 Tiptap 的只读模式或将 JSON 渲染为静态 HTML，复用同一套 schema 保证显示一致。
- **为什么不用 Markdown 纯文本**：育儿日记会插入图片、未来可能加表情/手账块，结构化 JSON 比 Markdown 更可控、更易演进。

---

## 4. 数据库设计

> 设计要点：① 独立 `media` 表替代 JSON 数组；② 全表软删除 `deleted_at`；③ 三类时间分离；④ 标签系统（`tags` + `diary_tags`）；⑤ 用户四级角色 + 开放注册审批（`user.role` + `user.status`）；⑥ 记录人 `created_by`；⑦ 全文检索 FTS（`diaries.content_text` + GIN）；⑧ AI 月报/年报缓存（`reports`）。所有访问走账号，无分享链接表。

### 4.1 通用约定

- 主键统一 `uuid`（`gen_random_uuid()`），不用自增整数（避免暴露记录量、利于分布式导出）。
- 所有业务表带 `created_at timestamptz default now()` 与 `deleted_at timestamptz`（软删除）。
- **软删除统一过滤**：所有查询默认 `WHERE deleted_at IS NULL`。
  > **实现方式**：用 **SQLAlchemy 的全局过滤**——在查询层统一加 `deleted_at IS NULL` 条件（可借 `with_loader_criteria` 事件或基类查询封装），"删除"操作改为 `UPDATE ... SET deleted_at = now()`。封装一个 `BaseModel` + 软删除 mixin，所有业务模型继承，避免漏写。
- 外键统一 `ON DELETE RESTRICT`（软删除体系下不应发生级联硬删）。
- 时间统一 `timestamptz`（存 UTC），前端按本地时区展示。

### 4.2 ER 关系总览

```
babies ──┬──< diaries ──< diary_tags >── tags
         │        │
         │        └──< media (owner_type=diary)
         ├──< milestones ──< media (owner_type=milestone)
         ├──< plans ──< plan_tasks ──< media (owner_type=plan_task)
         ├──< growth_records
         ├──< vaccines
         └──< reports (AI 月报/年报缓存)

media 通过 (owner_type, owner_id) 多态关联到 diary/milestone/growth/plan_task
user ──< diaries/milestones/... (created_by, 记录人)
user 由 fastapi-users 管理；user 上扩展 role(admin/editor/family/visitor) + status(pending/active/disabled)
```

### 4.3 babies

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| name | text not null | |
| nickname | text | |
| birthday | date not null | |
| avatar_url | text | |
| created_at | timestamptz | |
| deleted_at | timestamptz | 软删除 |

**索引**：`idx_babies_deleted_at`（配合软删除过滤）。

### 4.4 diaries

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk → babies) not null | |
| type | enum(text/image/video/audio) not null | |
| content | jsonb | 富文本（Tiptap / ProseMirror JSON） |
| content_text | text | 从 `content` 抽取的纯文本，供全文检索 |
| recorded_at | timestamptz not null | 用户指定的"事件发生时间" |
| unlock_at | timestamptz (nullable) | 可见时间，"写给未来的信"用 |
| created_by | uuid (fk → user) | 记录人（哪个账号写的） |
| created_at | timestamptz | 记录创建时间 |
| deleted_at | timestamptz | |

**索引**：
- `idx_diaries_baby_recorded (baby_id, recorded_at DESC) WHERE deleted_at IS NULL` —— 时光轴按月查询的主索引。
- `idx_diaries_baby_created (baby_id, created_at DESC)` —— "最近创建"排序备用。
- `idx_diaries_fts USING GIN (to_tsvector('simple', content_text)) WHERE deleted_at IS NULL` —— 全文检索（语音转文字 + 日记正文）。中文可用 `simple` 分词 + 应用层分词，或装 `zhparser` 插件。
- `idx_diaries_unlock (baby_id, unlock_at) WHERE unlock_at IS NOT NULL` —— "写给未来的信"到期可见查询。

> **记录人 `created_by`**：模型从第一天就带此字段，使"谁记的"可追溯（多人协作刚需）。同样的 `created_by` 也加到 `milestones / growth_records / plans` 等内容表（此处不逐一重列）。
> **Tiptap JSON ↔ FTS**：写入时由 `content`（JSON）抽取出 `content_text`（纯文本）一并落库；语音转文字结果也写入 `content_text`，使语音日记可被检索。

### 4.5 media（核心）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| owner_type | enum(diary/milestone/growth/plan_task) not null | 归属对象类型 |
| owner_id | uuid not null | 归属对象 id（多态关联） |
| storage_key | text not null unique | `babies/{id}/{uuid}.{ext}`，不用原始文件名 |
| type | enum(image/video/audio) not null | |
| exif_taken_at | timestamptz (nullable) | 第三类时间：拍摄时间 |
| width / height | int (nullable) | |
| duration | int (nullable) | 秒，视频/音频 |
| transcode_status | enum(pending/done/failed) | 视频转码状态 |
| created_at | timestamptz | |
| deleted_at | timestamptz | |

**索引**：
- `idx_media_owner (owner_type, owner_id) WHERE deleted_at IS NULL` —— 反查某条日记/里程碑的所有媒体。
- `idx_media_baby_exif (baby_id, exif_taken_at)` —— 按拍摄时间排序、"年度精选照片"用。
- `uniq_media_storage_key (storage_key)` —— 防止同 key 重复入库。

> **多态关联说明**：用 `owner_type + owner_id` 而非多个 nullable 外键。代价是数据库无法用外键约束保证 `owner_id` 有效，需应用层保证；收益是加新归属类型无需改表结构。一人项目权衡下选简单。

### 4.6 milestones

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| title | text not null | 第一次翻身 |
| happened_at | date not null | |
| age_months | int | 缓存：happened_at − birthday，写入时算好 |
| is_custom | bool default false | |
| created_at / deleted_at | timestamptz | |

**索引**：`idx_milestones_baby_happened (baby_id, happened_at) WHERE deleted_at IS NULL`。

> `age_months` 是冗余缓存，需在写入/改 `happened_at` 时同步更新；好处是成长大事记按月龄排序不必每次现算。

### 4.7 plans

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| title | text not null | 语言启蒙计划 |
| start_age_months / end_age_months | int | |
| status | enum(not_started/active/done) default 'not_started' | |
| review_note | text | 复盘 |
| created_at / deleted_at | timestamptz | |

**索引**：`idx_plans_baby_status (baby_id, status) WHERE deleted_at IS NULL`。

### 4.8 plan_tasks

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| plan_id | uuid (fk → plans) not null | |
| title | text not null | 认识红色 |
| is_done | bool default false | |
| done_at | timestamptz (nullable) | |
| created_at / deleted_at | timestamptz | |

**索引**：`idx_plan_tasks_plan (plan_id) WHERE deleted_at IS NULL`。

> 完成率 = `count(is_done) / count(*)`，建议读取时计算或用 plans 上的 rollup 字段缓存，视任务量决定。任务证据走 `media`（owner_type=plan_task）。

### 4.9 growth_records

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| type | enum(height/weight/head) not null | |
| value | numeric(6,2) not null | |
| measure_date | date not null | |
| created_at / deleted_at | timestamptz | |

**索引**：`idx_growth_baby_type_date (baby_id, type, measure_date) WHERE deleted_at IS NULL` —— 生长曲线按类型取时间序列。

### 4.10 vaccines

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| name | text not null | |
| due_date | date not null | |
| is_done | bool default false | |
| created_at / deleted_at | timestamptz | |

**索引**：`idx_vaccines_due (baby_id, due_date) WHERE is_done = false AND deleted_at IS NULL` —— 部分索引，只索引未完成的，提醒查询快。

### 4.11 tags / diary_tags（标签系统）

> 标签让日记可分类、可筛选（如"生病""旅行""第一次"）。

**tags**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | 标签按宝宝隔离 |
| name | text not null | 如"生病""旅行""第一次" |
| created_at / deleted_at | timestamptz | |

**约束/索引**：`uniq_tags_baby_name (baby_id, name) WHERE deleted_at IS NULL` —— 同宝宝下标签名唯一。

**diary_tags**（多对多关联）

| 字段 | 类型 | 说明 |
|------|------|------|
| diary_id | uuid (fk → diaries) not null | |
| tag_id | uuid (fk → tags) not null | |

**约束/索引**：主键 `(diary_id, tag_id)`；`idx_diary_tags_tag (tag_id)` —— 按标签反查日记。

### 4.12 user（fastapi-users 管理 + 角色 + 审批状态）

由 **fastapi-users** 管理用户表（邮箱密码登录、密码哈希、token 策略）。在用户模型上扩展角色与审批状态字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | fastapi-users 生成（默认 UUID 主键） |
| email | text unique | 登录邮箱 |
| hashed_password | text not null | fastapi-users 管理（Argon2 / bcrypt） |
| is_active / is_superuser / is_verified | bool | fastapi-users 内置字段（`is_active=false` 可作停用兜底） |
| name | text | 显示名（如"爸爸""奶奶"） |
| role | enum(admin/editor/family/visitor) not null default 'visitor' | 四级角色，见 [5.1](#51-鉴权与权限模型) |
| status | enum(pending/active/disabled) not null default 'pending' | 审批状态：新注册为 pending |
| approved_by | uuid (fk → user, nullable) | 审批通过的管理员 |
| approved_at | timestamptz (nullable) | 审批时间 |
| created_at | timestamptz | |

**索引**：`idx_user_status (status) WHERE status = 'pending'` —— 管理员查待审批列表。

> **管理员种子账号**：通过初始化脚本/种子数据直接以 `role=admin, status=active` 创建（你 + 配偶）。
> **开放注册 + 审批流程**：任何人可注册 → 账号落 `status=pending`（尚不能访问业务数据）→ 管理员在后台看到待审批 → **通过并赋角色**（`status=active` + 设 `role`）或 **拒绝**（删除 / `disabled`）。`pending`/`disabled` 账号登录后只能看到"等待审批/已停用"提示，拿不到任何数据。角色与状态变更只能由管理员操作。

### 4.13 reports（AI 月报 / 年报缓存）

> AI 生成成本高且结果稳定，缓存避免重复生成。

| 字段 | 类型 | 说明 |
|------|------|------|
| id | uuid (pk) | |
| baby_id | uuid (fk) not null | |
| type | enum(monthly/yearly) not null | 月报 / 年报 |
| period | text not null | 周期标识，如 `2025-03` / `2025` |
| content | jsonb not null | 生成的结构化报告（文本 + 引用的 media id） |
| status | enum(pending/done/failed) default 'pending' | 异步生成状态 |
| created_at / deleted_at | timestamptz | |

**约束/索引**：`uniq_reports_baby_type_period (baby_id, type, period) WHERE deleted_at IS NULL` —— 同周期同类型只一份。

> "每年自动精选照片"复用此机制（或单独 `selections` 表）：基于 `media.exif_taken_at` 时间分布 + 简单质量启发式挑选，结果可并入年报 `content`。

---

## 5. 对外接口设计

> 前端 SPA 通过下列 REST 接口完成全部读写（表单写入与列表查询统一走 API，也直接服务移动端）。**所有接口走 token 鉴权 + 角色过滤，无免鉴权分享路由。** 接口契约可由 FastAPI 自动生成的 OpenAPI 文档（`/docs`）实时查看。

### 5.1 鉴权与权限模型

**四级角色**，全部走账号（无免注册分享链接）。新账号 `status=pending`，审批通过前无任何数据访问权：

| 角色 | 获得方式 | 权限 |
|------|----------|------|
| 管理员 admin（你 + 配偶） | 初始化种子创建 | 读写全部 + **用户管理（审批注册、改角色、停用）** + 导出 |
| 编辑者 editor | 注册 → 管理员审批赋角色 | 读写**全部内容**（日记/计划/里程碑/疫苗/成长/标签，含改删他人内容）；**不能**管理用户 |
| 家庭成员 family（爷爷奶奶等） | 注册 → 管理员审批赋角色 | 读全部 + 写日记/上传媒体（含语音）；只能改删**自己创建**的内容；不能管理计划/里程碑/疫苗、不能管理用户 |
| 访客 visitor | 注册 → 管理员审批赋角色 | 仅只读；不能写 |

**权限矩阵（要点）**

| 操作 | admin | editor | family | visitor |
|------|:---:|:---:|:---:|:---:|
| 读时光轴/里程碑/成长 | ✅ | ✅ | ✅ | ✅ |
| 写日记 / 传媒体 | ✅ | ✅ | ✅ | ❌ |
| 改/删他人内容 | ✅ | ✅ | ❌（仅自己创建的） | ❌ |
| 管理计划 / 里程碑 / 疫苗 / 标签 | ✅ | ✅ | ❌ | ❌ |
| 用户管理（审批/改角色/停用） | ✅ | ❌ | ❌ | ❌ |
| 全量导出 | ✅ | ❌ | ❌ | ❌ |

- 主接口**每个**受保护路由通过 FastAPI **依赖注入（`Depends(current_active_user)` + 角色校验依赖）** 取当前用户并**校验 `status=active` + 角色**。鉴权天然集中在后端依赖层（无前端中间件可绕过）。`pending`/`disabled` 或越权一律 `FORBIDDEN(403)`。
- "仅能改自己创建的内容"靠 `created_by` 判定。
- 加锁内容（`unlock_at` 未到）对所有角色（含 admin 的只读页）不可见，仅到期解锁。

### 5.2 统一响应格式

所有接口返回统一信封：

```jsonc
// 成功
{ "success": true, "data": { /* ... */ }, "error": null, "meta": { "total": 120, "page": 1, "limit": 20 } }
// 失败
{ "success": false, "data": null, "error": { "code": "UNAUTHORIZED", "message": "请先登录" } }
```

### 5.3 统一错误码

| code | HTTP | 含义 |
|------|------|------|
| `UNAUTHORIZED` | 401 | 未登录 / session 失效 |
| `FORBIDDEN` | 403 | 无权限 |
| `NOT_FOUND` | 404 | 资源不存在（无权访问的资源也统一返回此码，避免枚举探测） |
| `VALIDATION_ERROR` | 422 | 入参校验失败（附 `fields`） |
| `RATE_LIMITED` | 429 | 触发限流 |
| `INTERNAL` | 500 | 服务端错误（不泄露细节） |

### 5.4 主接口（需鉴权）

```
GET    /api/diaries?year=2025&month=3&tag=<tagId>
POST   /api/diaries
PUT    /api/diaries/:id
DELETE /api/diaries/:id            # 软删除

GET    /api/plans?status=active
POST   /api/plans/:id/tasks/:taskId/complete

GET    /api/tags
POST   /api/tags

GET    /api/search?q=xxx&babyId=    # 全文检索（Postgres FTS）
GET    /api/reports?type=monthly&period=2025-03   # AI 月报/年报（命中缓存或触发生成）

POST   /api/upload/sts             # 返回 OSS 临时凭证，前端直传
POST   /api/media/confirm          # 直传完成后回调，落 media 记录

# 用户管理（仅 admin）
GET    /api/users?status=pending   # 列出账号 / 待审批
PATCH  /api/users/:id/approve      # 审批通过并赋角色（status=active + role）
PATCH  /api/users/:id              # 改角色 / 停用（disabled）

# 注册与登录（公开）
POST   /api/auth/register          # 邮箱密码注册，落 status=pending
POST   /api/auth/login             # 邮箱密码登录（fastapi-users）；pending/disabled 登录后无数据访问
```

**契约示例 · `POST /api/diaries`**

```jsonc
// Request
{
  "babyId": "uuid",
  "type": "image",
  "content": { "type": "doc", "content": [ /* Tiptap/ProseMirror JSON */ ] },
  "recordedAt": "2025-03-12T08:00:00Z",
  "unlockAt": null,
  "tagIds": ["uuid", "uuid"],
  "mediaKeys": ["babies/<id>/<uuid>.jpg"]   // 已直传完成的 storage_key
  // content_text 由服务端从 content 抽取，前端不必传；created_by 取自 session
}
// Response 200
{ "success": true, "data": { "id": "uuid", "createdAt": "..." }, "error": null }
```

**契约示例 · `POST /api/upload/sts`**

```jsonc
// Request
{ "babyId": "uuid", "ext": "jpg", "ownerType": "diary" }
// Response 200
{ "success": true, "data": {
    "storageKey": "babies/<id>/<uuid>.jpg",
    "credentials": { "accessKeyId": "...", "accessKeySecret": "...", "securityToken": "...", "expiration": "..." },
    "uploadHost": "https://<bucket>.oss-cn-...aliyuncs.com"
}, "error": null }
```

### 5.5 访客只读访问

访客（`role=visitor`）与其他角色一样走主接口 + session 鉴权，服务端按角色过滤：只返回读类数据、写类接口一律 403、加锁内容不可见、媒体只返回短时效签名 URL（绝不返回原始 `storage_key`）。无独立的免鉴权分享路由。

---

## 6. 关键流程时序

> 三条最容易踩坑的链路，画清时序避免实现时反复返工。

### 6.1 写日记 + 媒体直传 OSS

```
浏览器                  FastAPI 后端             OSS
  │  1. POST /api/upload/sts                       │
  │ ─────────────────────►│                        │
  │                       │ 2. 校验 session         │
  │                       │    生成 STS 临时凭证     │
  │  3. 返回凭证 + key      │                        │
  │ ◄─────────────────────│                        │
  │  4. PUT 文件（直传，不过后端）                    │
  │ ───────────────────────────────────────────────►│
  │  5. 上传完成                                      │
  │ ◄───────────────────────────────────────────────│
  │  6. POST /api/media/confirm (storage_key, 元数据)│
  │ ─────────────────────►│                        │
  │                       │ 7. 落 media + diaries    │
  │                       │    一个事务              │
  │  8. 返回日记           │                        │
  │ ◄─────────────────────│                        │
```

**坑点**：第 6 步 confirm 前文件已在 OSS 但 DB 无记录 → 产生"孤儿文件"。对策：OSS 生命周期规则定期清理 N 天内未被 confirm 的 key；confirm 失败时前端重试。

### 6.2 视频异步转码

```
confirm 时 transcode_status = pending
  → 触发 OSS 媒体处理 / 云函数（ffmpeg）
  → 转码完成回调 → 更新 transcode_status = done + duration/分辨率
  → 前端轮询或 SSE 感知状态，pending 时显示占位
```

**坑点**：转码失败要可重试，不能卡死在 pending。failed 状态前端给"重新转码"入口。

### 6.3 开放注册 + 管理员审批

```
访客                     FastAPI 后端             管理员
  │ 1. POST /api/auth/register (邮箱+密码)            │
  │ ─────────────────────►│                          │
  │                       │ 2. 建号 status=pending    │
  │ 3. 返回"等待审批"      │    role=visitor(默认)     │
  │ ◄─────────────────────│                          │
  │                       │ 4. 待审批进 admin 列表 ──►│
  │                       │ 5. PATCH /users/:id/approve（赋 role + active）
  │                       │ ◄────────────────────────│
  │ 6. 登录 → status=active → 按角色放行              │
```

**坑点**：① `pending`/`disabled` 账号登录成功也**不能拿到任何业务数据**（鉴权要校验 `status=active`，不能只看"登录成功"）；② 审批赋角色要在服务端校验操作者是 admin；③ 媒体一律短时效签名 URL，不返回原始 `storage_key`。

---

## 7. 隐私与安全（工程级）

### 7.1 鉴权安全

> **分离架构下，鉴权集中在后端依赖层**——没有前端中间件可被绕过（如 Next.js 的 CVE-2025-29927 中间件绕过问题，在本架构下不存在）。

- **每个受保护路由**强制经 FastAPI 依赖（`Depends`）校验 token、`status=active`、角色——后端是唯一鉴权裁决点，前端 SPA 的路由守卫仅作 UX，不承担安全职责。
- **Token 安全**：JWT 建议存 **httpOnly + Secure + SameSite** Cookie（防 XSS 窃取 token）；设合理过期 + 刷新机制。
- **CSRF**：用 Cookie 携带 token 时需防 CSRF——同源部署 + `SameSite=Strict/Lax`，写接口可加 CSRF token 或校验 `Origin`/`Referer`。
- 后端依赖（FastAPI / fastapi-users / SQLAlchemy）纳入每年依赖体检。

### 7.1.1 账号、注册与角色安全

- **开放注册 + 审批闸门**：任何人可注册，但账号落 `status=pending`，**审批通过前拿不到任何业务数据**。审批是私有性的核心闸门——陌生人即使注册也只是个空壳 pending 账号。
- **状态 + 角色判定一律在服务端**：`status` 与 `role` 来自服务端 session/DB，**绝不信任前端传入值**。每个接口先校验 `status=active`，再校验角色，写接口再校验"是否本人内容（`created_by`）"。
- **防自助提权（Mass Assignment）**：注册与"自助更新个人资料"的入参 schema **绝不暴露 `role`/`status` 字段**，否则用户可自己把账号改成 `admin/active` 绕过审批。`role`/`status` 的写入**只允许管理员审批接口**完成，且服务端二次校验操作者是 admin。
- **最小权限默认**：新账号默认 `role=visitor`（只读），审批时由管理员显式提升，降级而非升级。
- **注册限流 + 防滥用**：注册/登录接口限流防爆破与批量注册（对应 `RATE_LIMITED`）；可选邮箱验证。pending 账号过多时管理员可批量清理。
- **密码安全**：交由 fastapi-users（Argon2/bcrypt 哈希）+ 接口限流。
- **审计**：注册审批、角色变更、账号停用等管理操作写审计日志（不含敏感隐私）。

### 7.2 媒体隐私

- 媒体全部存 OSS **私有桶**，访问走临时签名 URL。
- 上传走 **STS 临时凭证前端直传**，文件不经过 FastAPI 后端（视频会很大）。
- 媒体 key 用 `babies/{id}/{uuid}.{ext}`，不用原始文件名（避免冲突与中文路径问题）。
- 访客与各角色统一走 session 鉴权，媒体只下发短时效签名 URL，不暴露原始 `storage_key`。
- 日志不记录宝宝真实姓名、详细住址。

### 7.3 数据完整性

- 所有业务表软删除，永不物理删除。
- OSS 开版本控制 + 禁止覆盖写。

### 7.4 备份

- 数据库：`pg_dump` 每周自动备份到另一块云盘。
- 媒体：OSS 生命周期策略（不删除）。
- 每年一次全量导出（JSON + 原始文件）。
- **备份可恢复演练**：见 [第 13 章 E](#e-备份可恢复演练迭代三起) —— 备份能用是要验证的，不是假设的。

---

## 8. 配置与环境管理

> 一人维护、跨多年的系统，配置清单要显式可查，避免"密钥只在某人脑子里"。

### 8.1 环境变量清单

| 变量 | 用途 | 示例 / 备注 |
|------|------|------------|
| `DATABASE_URL` | Postgres 连接串（async 驱动） | `postgresql+asyncpg://...` |
| `JWT_SECRET` | token 签名/加密密钥 | 随机 ≥32 字节 |
| `JWT_LIFETIME_SECONDS` | token 有效期 | 如 3600（含刷新机制） |
| `FRONTEND_ORIGIN` | 前端来源（同源可留空） | 跨域时配 CORS 白名单 |
| `OSS_REGION` / `OSS_BUCKET` | 对象存储 | 私有桶 |
| `OSS_STS_ROLE_ARN` | STS 扮演角色 | 仅授最小权限 |
| `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET` | 服务端签发 STS 用 | **绝不下发前端** |
| `SIGNED_URL_TTL` | 媒体签名 URL 时效 | 默认 600（秒） |
| `ORPHAN_CLEANUP_DAYS` | 孤儿文件清理阈值 | 默认 7 |

### 8.2 密钥管理

- 所有密钥走环境变量 / 云密钥管理服务，**绝不硬编码进源码或提交进 git**。
- 启动时校验必需密钥存在，缺失即 fail-fast（清晰报错）。
- 任何疑似泄露的密钥立即轮换。

### 8.3 环境差异

| 环境 | 数据库 | 存储 | 备注 |
|------|--------|------|------|
| 本地开发 | 本地 Postgres（Docker） | OSS 测试桶 / 本地模拟 | `.env.local`，不入库 |
| 生产 | 云 Postgres（持久卷） | OSS 私有桶 | `.env.production`，密钥走密钥管理 |

---

## 9. 测试策略

> 目标覆盖率 **80%+**；测试分层，重点保关键流程与数据安全相关逻辑。

### 9.1 分层

| 层 | 范围 | 工具（建议） |
|----|------|------------|
| 单元测试 | 后端工具函数、完成率计算、age_months 计算、角色权限判定 | **pytest**（后端）/ Vitest（前端） |
| 集成测试 | FastAPI 路由、软删除过滤、事务落库、注册审批流 | **pytest + httpx + Testcontainers / 临时 Postgres** |
| E2E | 注册→审批→登录、写带图日记、访客只读访问 | Playwright（跨前后端） |

### 9.2 关键流程测试清单（必测）

- [ ] 软删除：删除后默认查询不返回；扩展未被绕过。
- [ ] 媒体直传 confirm 落库为一个事务；confirm 失败不产生半截记录。
- [ ] 注册审批：新账号 `pending` 时登录成功也拿不到任何业务数据；审批后 `active` 才放行。
- [ ] 角色权限：visitor 写接口返回 403；family 不能改他人内容、不能管理计划/用户；editor 不能管理用户。
- [ ] 媒体响应：任何角色都拿不到原始 `storage_key`，仅短时效签名 URL。
- [ ] 加锁内容：`unlock_at` 未到时对所有角色不可见。
- [ ] 鉴权：未登录访问主接口返回 401；前端绕过路由守卫直接调 API 仍被后端依赖拦截（403/401）。

### 9.3 TDD 口径

新功能与 bug 修复遵循 **RED → GREEN → REFACTOR**：先写失败测试，再写最小实现，再重构，最后验证覆盖率。

---

## 10. 可观测性与运维

### 10.1 日志

- 结构化日志（JSON），含请求 id、用户 id（不含宝宝姓名/住址）。
- 错误日志记录完整上下文（服务端），对外只返回脱敏 message。

### 10.2 监控与告警

| 指标 | 告警阈值（建议） |
|------|------------------|
| 服务存活 / 健康检查 | 连续失败即告警 |
| 转码失败率 | 持续 failed 即告警 |
| 备份任务 | 每周备份未成功即告警 |
| 证书有效期 | Caddy 自动续期；到期前提醒兜底 |
| 云账单 | 自动续费 + 到期/欠费提醒 |

### 10.3 备份与恢复

- `pg_dump` 每周 → 另一块云盘 + 定期同步到本地硬盘。
- **每季度一次恢复演练**（见第 13 章 E）：从备份在干净环境拉起，验证可读。

### 10.4 成本估算（粗算，按国内云 2C2G 起）

| 项 | 量级 | 月成本（参考） |
|----|------|----------------|
| 云服务器 2C2G | 1 台 | 几十元 |
| 对象存储 OSS | 随媒体增长，年增几十 GB | 个位~几十元（存储+流量） |
| 视频转码 | 按需 | 低频低成本 |
| 数据库 | 与 app 同机或独立小实例 | 含在服务器内 / 几十元 |

> 18 年的真实成本驱动主要是**媒体存储累积**，每年导出 + OSS 低频存储分层可控成本。

---

## 11. 长期风险与退出策略

> 这是一个跑 18 年、由一个人维护的系统。最大的风险不是 bug，而是**维护者消失后系统不可用、数据拿不出来**。下面三条比一半功能更重要。

### 11.1 一人维护风险

| 风险 | 对策 |
|------|------|
| 你太忙 / 失去兴趣，停止维护 | 系统须能"零维护运行"——不依赖需频繁更新的服务；依赖双双锁版本（`uv.lock` + pnpm lockfile）；最小化第三方 SaaS |
| 云服务欠费 / 停服 | 账单自动续费 + 到期提醒；关键数据多地备份（云盘 + 本地硬盘各一份） |
| 你出意外 | 配偶需能在"没有你"的情况下继续看、且能取走全部数据（见退出策略） |
| 技术栈过时 | 优先选长期维护的主流技术（React / FastAPI / Postgres）；避免小众框架；每年一次依赖体检 |

### 11.2 退出策略（系统死亡时仍能保住记录）

**核心要求：任何时候都能一键导出"脱离本系统也可读"的完整副本。**

- **全量导出**：一个命令产出 `export.zip`，含 `data.json`（全部结构化数据）+ `media/`（全部原始文件，按 `babies/{id}/...` 组织）+ `README` 说明数据结构。
- **静态站点兜底**：导出的同时生成一份纯静态 HTML 时光轴（无需后端、无需数据库，双击 index.html 即可看）。这是"开发者消失后家人仍能看"的保底方案。
- **可印成书**：日记 / 照片导出 PDF，物理介质永不依赖系统存活。

### 11.3 数据传递（交接给配偶 / 未来给孩子）

- 一份纸质或加密的"运维手册"：账号、云服务登录、续费方式、导出命令，放在配偶知道的地方。
- 域名 / 云账号挂在共同可访问的家庭账户下，不绑定单人手机号。
- **数据所有权属于家庭**：从设计上保证配偶无需你即可完成导出与查看。

---

## 12. 迭代路线图

> 带验收标准的迭代口径。**前一迭代验收通过再进入下一个，不并行铺开。** 每个迭代独立可用、可验证。

### 迭代一 · 最小闭环

先验证"我会持续记录"这一件事，比任何其他功能都重要。

**功能清单**
- 基础工程：前端 Vite + React / 后端 FastAPI + SQLAlchemy + Alembic / PostgreSQL / fastapi-users
- **账号体系**：开放注册 + 邮箱密码登录；四级角色（admin/editor/family/visitor）+ 审批状态（`user.role` + `user.status`）；管理员种子账号；管理员审批后台
- 时光轴列表（按月分组）
- 写日记（**Tiptap** 富文本 + 多图，前端直传 OSS；正文存 JSON + 抽 `content_text`）
- `media` 表 + 全表软删除（SQLAlchemy 全局过滤实现）+ `created_by` 记录人，从第一天就上
- 配置与环境管理（第 8 章）+ 关键流程测试骨架（第 9 章）

**验收标准（进入迭代二的条件）**
- [ ] 管理员种子账号可登录；陌生人能注册（落 pending），审批前拿不到数据，审批赋角色后可用
- [ ] 角色权限生效：visitor 只读、family 只能改自己内容、editor 不能管用户、越权返回 403；状态+角色判定在服务端
- [ ] 鉴权落在后端依赖层（前端绕过路由守卫直调 API 仍被拦截）
- [ ] 能用 Tiptap 写带多图日记，文件直传 OSS 且 confirm 落库无孤儿
- [ ] 时光轴按月正确展示、可跳转；`created_by` 正确记录
- [ ] 软删除扩展生效，删除项不出现在默认查询
- [ ] **关键：连续 4 周、每周至少记录 2 次**（验证留存，而非功能）

### 迭代二 · 成长核心

**功能清单**
- 里程碑管理（预设 + 自定义）+ 按月龄时间线
- 成长数据录入（身高 / 体重 / 头围）
- WHO 生长曲线绘制（叠加标准百分位线）
- 学习计划 + 任务打卡 + 完成率自动计算 + 复盘笔记
- 标签系统（第 13 章 A）

**验收标准**
- [ ] 里程碑按月龄正确排在时间线
- [ ] 录入数据后曲线能叠加 WHO 标准线
- [ ] 学习计划完成率随打卡自动更新
- [ ] 日记可打标签、可按标签筛选

### 迭代三 · 家庭可用

**功能清单**
- 亲友访问：访客注册 + 管理员审批 + 访客只读访问（账号制，替代分享链接）
- 视频上传与异步转码
- 语音记录 + 自动转文字
- 疫苗提醒（手动配置 + 提醒周期）
- **全量导出 + 静态兜底**（退出策略落地第一步——数据安全底线，不拖到二期）
- 备份可恢复演练机制（第 13 章 E）

**验收标准**
- [ ] 访客账号经审批后可只读访问；停用账号立即失去访问
- [ ] 访客响应不泄露 storage_key 与任何可写接口；加锁内容不可见
- [ ] 视频能异步转码并播放，失败可重试
- [ ] 全量导出命令可用，导出的静态站点可脱离系统打开
- [ ] 至少完成一次备份恢复演练并通过

### 迭代四 · 进阶（原"二期"，全部实现）

**功能清单**
- 全文检索（Postgres FTS：`content_text` + GIN；日记 + 语音转文字均可检索）
- AI 自动生成月报 / 年报（异步生成 + `reports` 表缓存）
- 每年自动精选照片（基于 `media.exif_taken_at` + 质量启发式）
- 日记 / 照片导出 PDF（可印成书）
- 写给未来的信（`unlock_at` 到期前不可见，到期解锁）

**验收标准**
- [ ] 检索能命中日记正文与语音转写文本，按时间/相关度返回
- [ ] 月报/年报可生成、命中缓存不重复生成、失败可重试
- [ ] 年度精选照片可生成并并入年报
- [ ] PDF 导出内容完整、可打印
- [ ] 设了 `unlock_at` 的内容到期前对所有角色不可见，到期后可见

### 迭代五 · 增强（原"演进建议"，全部实现）

**功能清单**
- PWA 离线草稿箱（弱网先存本地，恢复后同步）
- 记录人展示（基于 `created_by`，区分爸妈/家人记录）
- CLI 批量导入历史照片（按文件夹日期 + EXIF 写入 `media`）
- 快捷键（`C` 写日记 / `P` 上传照片）
- 每日记录提醒推送
- 只读终端模式（去编辑按钮的纯净时间轴，未来给孩子看）

**验收标准**
- [ ] 断网可写草稿，恢复网络后自动同步且不丢失
- [ ] 时间轴可显示每条记录的记录人
- [ ] CLI 能从本地文件夹批量导入并正确解析 EXIF 拍摄时间
- [ ] 快捷键可用；每日提醒可配置开关
- [ ] 只读终端模式下无任何写入入口

---

## 13. 增强功能详述

> 本章列出的功能**全部纳入实现**（不再有"待评估"项）。标签/记录人/全文检索/AI 报告已进数据模型（第 4 章），其余进路线图（迭代四/五）。下表为索引：

| 功能 | 落地迭代 | 数据模型支撑 |
|------|----------|--------------|
| A. 标签系统 | 迭代二 | `tags` + `diary_tags`（4.11） |
| B. "那年今日" | 迭代五 | 复用 `recorded_at` 索引 |
| C. PWA 离线草稿箱 | 迭代五 | 本地 IndexedDB + 同步 |
| D. 记录人字段 | 迭代一起 | `created_by`（4.4） |
| E. 备份可恢复演练 | 迭代三起 | 运维脚本 |
| F. 全文检索 | 迭代四 | `content_text` + GIN（4.4） |
| AI 月报/年报 + 年度精选 | 迭代四 | `reports`（4.13） |
| CLI 导入 / 快捷键 / 每日推送 / 只读终端 | 迭代五 | 复用现有表 |

### A. 标签系统（迭代二）

- 数据模型：`tags` + `diary_tags`（见 4.11）。
- 价值：① 日记可分类、按标签筛选；② 检索与"那年今日"等可结合标签；③ 为未来"按主题导出/成册"打基础。

### B. "那年今日"回顾（迭代五）

- 能力：首页/推送展示"N 年前的今天"的日记与照片，复用 `recorded_at` 索引，零新增表。
- 价值：低成本提升留存与情感价值，契合"安静地给家人记录"。

### C. PWA 离线草稿箱（迭代五）

- 能力：弱网/无网时日记先存浏览器本地（IndexedDB），恢复网络后自动同步落库；媒体待联网再直传 OSS。
- 价值：进一步降低记录门槛——"想记的当下"往往网络不稳（户外、医院）。
- 坑点：同步要幂等（草稿带本地临时 id，落库后映射真实 id），避免重复。

### D. 记录人字段 created_by（迭代一起）

- 能力：每条内容记录创建账号（`created_by`，见 4.4），时间轴可显示"谁记的"。
- 价值：多人协作（爸妈 + 家庭成员）区分来源；也是"仅能改自己内容"权限判定的依据。

### E. 备份可恢复演练（迭代三起）

- 能力：把"备份能用"从假设变成**可验证**——脚本定期在干净环境从最新备份拉起 Postgres + 抽样校验媒体可读，结果写入运维日志/告警。
- 价值：18 年系统里，"备份不可恢复"是最隐蔽的致命风险。
- 节奏：按季度演练。

### F. 全文检索（迭代四）

- 能力：Postgres FTS，对 `diaries.content_text`（日记正文 + 语音转写文本）建 GIN 索引，`GET /api/search` 查询。
- 中文分词：先用 `simple` + 应用层分词起步，量大再装 `zhparser` 插件，不引外部搜索引擎。

### G. 其余增强（迭代五）

| 功能 | 说明 |
|------|------|
| CLI 导入工具 | 从本地文件夹按日期批量导入历史照片（含 EXIF 写入 `media`） |
| 快捷键 | `C` 快速写日记，`P` 上传照片 |
| 每日推送 | 一句"今天宝宝有什么值得记的吗？"（可配置开关） |
| 只读终端模式 | 去掉所有编辑按钮，纯净时间轴——未来给孩子看 |

---

## 14. 一句话总结

你不是在做"网站"，你是在给宝宝写一个跨 18 年的、只属于你们家的信息系统。
简单、干净、可控、**数据可迁移且能脱离系统存活**，比"大而全""先进"重要一万倍。
