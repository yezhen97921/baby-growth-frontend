import { test, expect } from '@playwright/test'

// 冒烟：无需后端。验证 SPA 启动、未登录被重定向到登录页、登录表单可见。
test('未登录访问根路径 → 重定向到登录页', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: '登录' })).toBeVisible()
  await expect(page.getByPlaceholder('you@example.com')).toBeVisible()
})

test('可切换到注册页', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: '注册申请' }).click()
  await expect(page).toHaveURL(/\/register$/)
  await expect(page.getByRole('heading', { name: '注册申请' })).toBeVisible()
})
