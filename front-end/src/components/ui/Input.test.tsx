import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Input } from './Input'

afterEach(cleanup)

function Controlled() {
  const [v, setV] = useState('hello')
  return <Input allowClear value={v} onChange={(e) => setV(e.target.value)} />
}

describe('Input · allowClear', () => {
  it('点击清空按钮经真实 onChange 清空受控值', () => {
    render(<Controlled />)
    const input = screen.getByRole('textbox') as HTMLInputElement
    expect(input.value).toBe('hello')
    fireEvent.click(screen.getByLabelText('清空'))
    expect(input.value).toBe('')
  })

  it('值为空时不渲染清空按钮', () => {
    render(<Input allowClear value="" onChange={() => {}} />)
    expect(screen.queryByLabelText('清空')).toBeNull()
  })
})
