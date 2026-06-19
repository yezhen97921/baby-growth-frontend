import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import './index.css'
import App from './App'
import { queryClient } from '@/lib/queryClient'
import { AuthProvider } from '@/lib/auth'
import { ThemeProvider } from '@/components/ThemeProvider'
import { applyTheme } from '@/lib/theme'

// 首屏先应用主题，避免无样式闪烁（ThemeProvider 挂载后接管后续同步）。
// Halo 暗色为默认：仅当用户显式选过亮色（'0'）时走亮色。
applyTheme({ dark: localStorage.getItem('bgp-dark') !== '0' })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
