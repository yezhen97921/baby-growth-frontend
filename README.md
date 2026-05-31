# baby-growth-frontend

「进一 · 成长记录」——私有家庭育儿记录平台的**前端**。React + Vite + TypeScript SPA。

本项目由三个仓库组成：

| 仓库 | 职责 |
|------|------|
| **baby-growth-frontend**（本仓库） | 前端 React SPA |
| [baby-growth-backend](https://github.com/yezhen97921/baby-growth-backend) | 后端 FastAPI |
| [baby-growth-deploy](https://github.com/yezhen97921/baby-growth-deploy) | 生产部署编排 |

> 需求文档与设计稿（`prd/`、`ui/`）单独留存，不在代码仓库内。

## 本地开发

```bash
cd front-end
pnpm install
pnpm dev          # http://localhost:5173 ，/api 代理到 http://localhost:8000
pnpm test         # Vitest 单测
pnpm build        # tsc -b && vite build → dist/
```

> 需先启动 [baby-growth-backend](https://github.com/yezhen97921/baby-growth-backend)（`:8000`）联调。
> 前端代码与详细说明在 [`front-end/`](front-end/)，见其 [README](front-end/README.md)。

## 镜像与发布

- 推送到 `main` → CI（先跑 vitest，再构建）推送 `ghcr.io/yezhen97921/baby-growth-frontend:latest`
- 打版本 tag → 语义化镜像：`git tag v1.2.3 && git push origin v1.2.3` → `:1.2.3`
- 多阶段构建：Node 22 + pnpm → nginx 托管静态产物（见 [`front-end/Dockerfile`](front-end/Dockerfile)）
