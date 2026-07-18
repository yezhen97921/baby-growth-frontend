/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'

// 开发期把 /api 代理到本地 FastAPI，保持与生产同源行为一致，免 CORS。
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // 可安装 PWA：预缓存静态壳、自动更新。绝不缓存 /api/*（鉴权响应），交由网络直取。
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'],
        // 导航回退只服务应用壳；后端接口一律不走 SW 缓存，避免缓存到鉴权/私有数据。
        navigateFallbackDenylist: [/^\/api\//],
        // 不为 /api 配置任何 runtimeCaching → 保持 NetworkOnly（默认直连网络）。
      },
      manifest: {
        name: '进一 · 成长记录',
        short_name: '进一',
        description: '私有的家庭育儿记录平台',
        lang: 'zh-CN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // 近黑背景为暗色默认主题基调；品牌绿 #2f9e60 用于图标。
        background_color: '#0A0B0F',
        theme_color: '#0A0B0F',
        icons: [
          {
            src: 'pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 放行 whistle 联调用的虚拟域名（浏览器以 test.bgp.local 为 origin 命中本地，详见 deploy/whistle.rules）
    allowedHosts: ['test.bgp.local'],
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    // e2e/ 交给 Playwright，勿被 Vitest 收录
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
})
