# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

「进一 · 成长记录」私有家庭育儿记录平台的**前端** SPA（React 19 + Vite + TypeScript strict）。

## 仓库布局（重要）

实际前端代码不在仓库根，而在 **`front-end/`** 子目录。所有 `pnpm` 命令都要先 `cd front-end`。
仓库根只放 `README.md`、`.github/workflows/`（CI）。

本项目由三个独立仓库组成：本仓库（前端）、`baby-growth-backend`（FastAPI）、`baby-growth-deploy`（生产编排）。

## 常用命令

全部在 `front-end/` 目录下执行（包管理器固定为 **pnpm**）：

```bash
pnpm dev                          # http://localhost:5173 ，/api 代理到 :8000（见 vite.config.ts）
pnpm build                        # tsc -b && vite build → dist/（类型检查是构建的一部分，会因类型错误失败）
pnpm lint                         # eslint .
pnpm test                         # vitest run（CI 用这条）
pnpm test:watch                   # vitest 监听
pnpm vitest run src/lib/richtext.test.ts   # 跑单个测试文件
pnpm exec playwright install      # 首次跑 E2E 前装浏览器
pnpm test:e2e                     # playwright（webServer 会自动起 pnpm dev）
```

## 联调依赖

前端**直连真实后端，不含任何 mock**。开发前需先启动 `baby-growth-backend` 的 FastAPI（`:8000`）+ Postgres。
后端未起时应用停在登录页 / 各页显示加载或错误态——这是预期行为，不是 bug。

## 架构要点

**应用引导**（`src/main.tsx`）：Provider 嵌套顺序为
`QueryClientProvider → BrowserRouter → AuthProvider → ToastProvider → App`。
首屏前先 `applyTheme()` 防无样式闪烁。

**路由 + 权限**（`src/App.tsx` + `src/lib/auth.tsx`）：
- 路由级 `lazy()` 代码分割，每页（含 Tiptap/图表等重依赖）单独成 chunk。
- 守卫：`RequireActive`（登录 + 状态分流 pending/disabled/active）、`RequireRole`（最低角色门槛，`ROLE_RANK: visitor<family<editor<admin`）、`RedirectIfAuthed`。
- ⚠️ **守卫仅作 UX**。真正的权限裁决在后端依赖层；绕过守卫直调 API 仍被后端拦截。新增受限功能时，前端门禁只是镜像，**不要把它当作安全边界**。

**API 客户端**（`src/lib/api.ts`）：
- 统一信封 `{ success, data, error, meta }`，错误抛 `ApiError`（带 `code`/`status`/`fields`）。
- 收到 401 触发全局 `onUnauthorized`（auth 层订阅后清空用户、跳登录）。
- 对 fastapi-users 的非信封响应（204/裸 JSON）做容错。
- 用 `api.get/post/put/patch/del`；分页列表用 `api.getWithMeta` 拿 `meta`。
- 所有请求带 `credentials: 'include'`（JWT 存 httpOnly Cookie）。

**鉴权特殊点**：登录走 fastapi-users 表单端点 `/api/auth/login`（`x-www-form-urlencoded`，字段 `username`/`password`），**不走信封**；`/users/me` 返回 snake_case，经 `mapMe()` 映射为前端 `User`。其余业务接口走 `/api/*` 信封 + camelCase。

**特性目录约定**（`src/features/<feature>/`）：每个特性自带 `*Page.tsx` + 本地 `api.ts`（该特性的查询/变更封装）。新增特性按此结构组织，不要把特性 API 散到 `src/lib`。
现有：`auth` `timeline`（Tiptap 写日记）`milestones` `plans` `growth`（WHO 百分位 SVG 曲线）`users`（审批/角色/停用）`letters` `report`（AI 月报）`export`。

**共享层 `src/lib/`**：`api` `auth` `types`（领域类型，对齐后端 camelCase 契约）`theme` `richtext` `upload` `queryClient` `baby` `tags` `compose` `format`。

**组件**：`components/ui/`（Icon / primitives / Modal / Toast）、`components/layout/`（Shell：侧栏/底Tab/顶栏/FAB、HeroHeader）。

**路径别名**：`@/*` → `src/*`（见 `vite.config.ts` 与 `tsconfig.app.json` 的 `paths`）。

## 设计系统

单一「Halo」主题，**暗色为默认**（含明暗切换）：近黑三层表面 + 绿主色 `#2f9e60` + 深绿强调 `#1b6b43`，移动优先。
品牌行动色（primary/accent）与输入框/按钮的「白→深绿」渐变描边环（CSS 变量 `--g1`/`--g2`）统一走 token；
四个语义信号色保留独立语义：success=lime / warning=amber / info=cyan / danger=`#FF3A5C`。
token 由 `src/lib/theme.ts` 编译为 `<html>` 上的 CSS 变量；结构样式在 `src/styles/app.css`；
Tailwind v4 工具类经 `src/index.css` 的 `@theme inline` 映射到同一组变量。
`src/design/handoff/` 是设计稿原件（视觉参照，**非生产代码**）。

## 安全约束（动这些地方时务必遵守）

- **任何 Tiptap JSON→HTML 渲染**（详情页/导出）必须过 `src/lib/richtext.ts` 的 DOMPurify + node/mark 白名单，过滤 `javascript:` 等危险协议（防存储型 XSS，回归见 `richtext.test.ts`）。
- **注册/自助更新入参不得包含 `role`/`status`**；角色/状态变更只走 admin 审批接口（前端 UI 与之对齐，后端二次校验）。
- 媒体直传：`upload.ts` 走 `POST /api/upload/sts` → ali-oss 浏览器直传 → 正文只引用 `storageKey`；后端**绝不返回**原始 `storage_key`，读取时下发短时效签名 URL。

## CI / 发布

推送 `main` / PR → CI 跑 `pnpm test`，**纯测试门禁，不构建镜像**。
生产发版走部署仓 `baby-growth-deploy` 的 `./release.sh prod`（本地多阶段构建 `bgp-frontend` 镜像：Node 22 + pnpm → nginx，见 `front-end/Dockerfile`；scp → 服务器 load，离线模式）；环境全景见部署仓 `ENVIRONMENTS.md`。
