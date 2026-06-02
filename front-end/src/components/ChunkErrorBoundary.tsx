/* 路由级错误边界：捕获 lazy() 动态 import 失败（Suspense 只处理 pending，不处理 reject）。
   常见于发版后旧 index.html 仍引用已失效的 hash chunk —— 命中 ChunkLoadError 时本会话自动 reload 一次，
   其余情况展示可重试的错误态，避免整树卸载白屏。 */
import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

const RELOAD_FLAG = 'bgp-chunk-reloaded'

function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error)
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(
    msg,
  )
}

export class ChunkErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error): void {
    // 旧 chunk 失效（发版后常见）：本会话自动 reload 一次拉取新产物。
    // 用 sessionStorage 标记，避免 chunk 真正 404 时陷入无限刷新。
    if (isChunkLoadError(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1')
      window.location.reload()
    }
  }

  private handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="muted" style={{ padding: '48px 0', textAlign: 'center' }}>
          页面加载失败，请重试。
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 10 }} onClick={this.handleReload}>
            重新加载
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
