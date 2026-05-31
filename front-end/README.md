# 进一 · 成长记录 — 前端（front-end）

私有家庭育儿记录平台的前端 SPA。按 `prd/baby-growth-platform-开发实现指南.md` 与
claude.ai/design 的「净白·商店」高保真原型（`ui/bgp/`）实现。

## 技术栈

- **Vite + React 19 + TypeScript（strict）**
- **React Router 7** 客户端路由
- **TanStack Query** 服务端状态（缓存 / 重试 / 失效）
- **Tailwind v4**（CSS-first `@theme`）+ 移植自设计稿的 token 化结构样式
- **Tiptap** 富文本日记编辑器（正文存 JSON + 抽取 content_text）
- **DOMPurify** 富文本 JSON→HTML 消毒（防存储型 XSS）
- **ali-oss** 浏览器端 OSS 直传（STS 临时凭证，按需动态加载）
- **Vitest + Testing Library** 单测；**Playwright** E2E

## 设计系统

- 单一「净白·商店」主题：亮白底 + 绿主色 `#2f9e60` + 橙高亮 `#f1812e`，移动优先，含暗色切换。
- token 由 `src/lib/theme.ts` 编译为 `<html>` 上的 CSS 变量；结构样式见 `src/styles/app.css`；
  Tailwind 工具类经 `src/index.css` 的 `@theme inline` 映射到同一组变量。
- 设计稿原件存于 `src/design/handoff/`（视觉参照，非生产代码）。
- 已移除设计探索工具（顶栏取色器 / 主题微调面板 / 「以此身份预览」/ 气质切换），仅保留暗色切换；
  角色来自登录用户。

## 目录结构

```
src/
├── lib/            api(信封+401) / auth(context+守卫) / upload(STS直传) / theme / richtext
│                   / queryClient / baby / tags / compose / format / types
├── components/
│   ├── ui/         Icon / primitives(Avatar/Photo/TagPill/Ring/Empty) / Modal / Toast
│   └── layout/     Shell(侧栏/底Tab/顶栏/FAB) / HeroHeader
├── features/
│   ├── auth/       登录 / 注册 / 等待审批 / 已停用
│   ├── timeline/   时光轴 + 写日记(Tiptap) + EntryCard + 小日历 + api
│   ├── milestones/ 里程碑（按月龄时间线）
│   ├── plans/      学习计划（环形完成率 + 打卡）
│   ├── growth/     成长看板（WHO 百分位 SVG 曲线 + 疫苗）+ who.ts
│   ├── users/      用户管理（审批 / 角色 / 停用 / 权限矩阵）
│   ├── letters/    写给未来的信
│   ├── report/     AI 月报
│   └── export/     导出 / 印成书
└── design/handoff/ claude.ai/design 原型参照
```

## 开发

```bash
pnpm install
pnpm dev            # http://localhost:5173 ，/api 代理到 http://localhost:8000
pnpm build          # tsc -b && vite build → dist/
pnpm lint
pnpm test           # Vitest 单测
pnpm test:e2e       # Playwright（需先 pnpm exec playwright install）
```

> **后端联调**：本前端直连真实后端（不含 mock）。需先启动 `../back-end` 的 FastAPI（`:8000`）
> 与 Postgres（仓库根 `docker-compose.dev.yml`）。未启动后端时，应用停在登录页 / 各页显示加载或错误态。

## 与后端契约

- 统一信封：`{ success, data, error, meta }`；错误码 `UNAUTHORIZED/FORBIDDEN/NOT_FOUND/VALIDATION_ERROR/RATE_LIMITED/INTERNAL`。
- API 字段 **camelCase**（`babyId`/`recordedAt`/`tagIds`/`mediaKeys`/`contentText`）。
- 鉴权：JWT 存 httpOnly Cookie，请求带 `credentials: 'include'`；登录走 fastapi-users 表单端点
  （`/api/auth/login`，form 编码），其余业务走 `/api/*` 信封。
- 媒体只接收短时效签名 URL（后端绝不返回 `storage_key`）。
- **鉴权裁决在后端**：前端路由守卫仅 UX，绕过守卫直调 API 仍被后端拦截。

## 安全要点

- 任何 Tiptap JSON→HTML 渲染（详情/导出）一律过 `src/lib/richtext.ts` 的 DOMPurify + node/mark 白名单，
  过滤 `javascript:` 等危险协议（见 `richtext.test.ts`）。
- 注册/自助更新入参不含 `role`/`status`；角色/状态变更只走 admin 审批接口（前端 UI 与之对齐，后端二次校验）。
