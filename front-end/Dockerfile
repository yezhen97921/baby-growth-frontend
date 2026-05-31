# 多阶段构建：Node 构建 → nginx 托管静态文件（开发实现指南 §6.2）
FROM node:22-alpine AS build
# pnpm 11 需要 Node 22（用到 Node 20 缺失的内置模块）；固定版本与 pnpm-lock.yaml(v9) 一致
RUN corepack enable && corepack prepare pnpm@11.5.0 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:alpine AS run
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
