import '@testing-library/jest-dom/vitest'

// Node 22+/25 暴露了一个实验性的内置全局 localStorage（未配置 --localstorage-file 时
// 其方法不完整，如缺少 clear），它会遮蔽 jsdom 提供的 Storage，导致依赖 localStorage 的
// 测试报错。这里用一个完整实现 Web Storage 接口的内存版覆盖，保证测试跨 Node 版本稳定。
class MemoryStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  clear(): void {
    this.store.clear()
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value))
  }
}

function installStorage(name: 'localStorage' | 'sessionStorage'): void {
  const storage = new MemoryStorage()
  Object.defineProperty(globalThis, name, {
    value: storage,
    configurable: true,
    writable: true,
  })
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, name, {
      value: storage,
      configurable: true,
      writable: true,
    })
  }
}

installStorage('localStorage')
installStorage('sessionStorage')
