/* 加载态（From Uiverse.io by Spacious74）：黑底圆角块 + 白字 + 投影，
   内含小型 spinner。fullPage 时占满视口居中（auth 引导期用）。 */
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
