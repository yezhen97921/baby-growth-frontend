import { defineConfig, devices } from '@playwright/test'

// E2E：默认对 dev server 跑。完整流程（注册→审批→登录、写带图日记、访客只读）
// 需后端 + Postgres 同时在线；冒烟用例仅验证 SPA 启动与未登录重定向。
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
