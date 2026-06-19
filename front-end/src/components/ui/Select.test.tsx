import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Select } from './Select'

afterEach(cleanup)

const OPTS = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
  { value: 'c', label: 'Cherry' },
]

describe('Select · 单选', () => {
  it('点击选项以 V（非数组）回调并关闭面板', () => {
    const onChange = vi.fn()
    render(<Select value={null} onChange={onChange} options={OPTS} />)
    fireEvent.click(screen.getByRole('button')) // 触发器
    fireEvent.click(screen.getByText('Banana'))
    expect(onChange).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('option')).toBeNull() // 已关闭
  })

  it('键盘：↓ 打开、↓ 移动高亮、Enter 选中', () => {
    const onChange = vi.fn()
    const { container } = render(<Select value={null} onChange={onChange} options={OPTS} />)
    const root = container.querySelector('.sel')!
    fireEvent.keyDown(root, { key: 'ArrowDown' }) // 打开（hi=0）
    fireEvent.keyDown(root, { key: 'ArrowDown' }) // hi=1
    fireEvent.keyDown(root, { key: 'Enter' }) // 选中 visible[1]
    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('点击外部关闭面板', () => {
    render(<Select value={null} onChange={vi.fn()} options={OPTS} />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getAllByRole('option')).toHaveLength(3)
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('option')).toBeNull()
  })

  it('Esc 关闭面板', () => {
    const { container } = render(<Select value={null} onChange={vi.fn()} options={OPTS} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.keyDown(container.querySelector('.sel')!, { key: 'Escape' })
    expect(screen.queryByRole('option')).toBeNull()
  })
})

describe('Select · 多选', () => {
  it('点击选项以 V[] 回调（追加 / 移除）', () => {
    const onChange = vi.fn()
    render(<Select mode="multiple" value={['a']} onChange={onChange} options={OPTS} />)
    fireEvent.click(screen.getByRole('button', { expanded: false })) // 触发器（区别于 chip 移除键）
    fireEvent.click(screen.getByText('Banana'))
    expect(onChange).toHaveBeenCalledWith(['a', 'b'])
  })

  it('搜索框按 label 文本过滤', () => {
    render(<Select mode="multiple" value={[]} onChange={vi.fn()} options={OPTS} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByPlaceholderText('输入以筛选…'), { target: { value: 'ban' } })
    expect(screen.getByText('Banana')).toBeInTheDocument()
    expect(screen.queryByText('Apple')).toBeNull()
    expect(screen.queryByText('Cherry')).toBeNull()
  })

  it('无匹配项显示 notFoundContent', () => {
    render(
      <Select mode="multiple" value={[]} onChange={vi.fn()} options={OPTS} notFoundContent="空空如也" />,
    )
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByPlaceholderText('输入以筛选…'), { target: { value: 'zzz' } })
    expect(screen.getByText('空空如也')).toBeInTheDocument()
  })
})

describe('Select · 禁用', () => {
  it('disabled 时点击不打开', () => {
    render(<Select value={null} onChange={vi.fn()} options={OPTS} disabled />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.queryByRole('option')).toBeNull()
  })
})
