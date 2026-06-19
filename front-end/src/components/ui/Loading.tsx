/* 加载态：渐变描边圆角块（随明暗切换内底/文字）+ 绿色环形 spinner。
   fullPage 时占满视口居中（auth 引导期用）。 */
import { Spinner } from './Spinner'

interface LoadingProps {
  label?: string
  /** 占满视口居中（默认为区块内居中）。 */
  fullPage?: boolean
}

export function Loading({ label = '加载中…', fullPage }: LoadingProps) {
  return (
    <div className="loader" role="status" style={fullPage ? { minHeight: '100vh' } : undefined}>
      <span className="loader-box">
        <Spinner size={15} />
        {label}
      </span>
    </div>
  )
}
