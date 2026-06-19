import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { InputNumber } from './InputNumber'

afterEach(cleanup)

function Controlled({ initial, min, max }: { initial: number | null; min?: number; max?: number }) {
  const [v, setV] = useState<number | null>(initial)
  return <InputNumber value={v} onChange={setV} min={min} max={max} />
}

describe('InputNumber · 失焦钳制', () => {
  it('低于 min 时失焦纠正为 min', () => {
    render(<Controlled initial={5} min={10} max={100} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.blur(input)
    expect(input.value).toBe('10')
  })

  it('高于 max 时失焦纠正为 max', () => {
    render(<Controlled initial={200} min={10} max={100} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.blur(input)
    expect(input.value).toBe('100')
  })

  it('范围内的值失焦不变', () => {
    render(<Controlled initial={50} min={10} max={100} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.blur(input)
    expect(input.value).toBe('50')
  })

  it('空值失焦保持空', () => {
    render(<Controlled initial={null} min={10} max={100} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.blur(input)
    expect(input.value).toBe('')
  })

  it('清空输入回调 null', () => {
    render(<Controlled initial={42} />)
    const input = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.change(input, { target: { value: '' } })
    expect(input.value).toBe('')
  })
})
