import { describe, it, expect } from 'vitest'
import { visibilityBadge } from './visibility'

describe('visibilityBadge · 日记可见性徽标', () => {
  it('all（默认全员可见）不显示徽标', () => {
    expect(visibilityBadge({ visibility: 'all', visibleTo: [] })).toBeNull()
  })

  it('private 标为「仅自己可见」+ 锁图标', () => {
    expect(visibilityBadge({ visibility: 'private', visibleTo: [] })).toEqual({
      icon: 'lock',
      label: '仅自己可见',
    })
  })

  it('specific 拿到名单时显示人数', () => {
    expect(visibilityBadge({ visibility: 'specific', visibleTo: ['a', 'b', 'c'] })).toEqual({
      icon: 'users',
      label: '仅 3 人可见',
    })
  })

  it('specific 名单被隐藏（空）时回退为通用文案', () => {
    expect(visibilityBadge({ visibility: 'specific', visibleTo: [] })).toEqual({
      icon: 'users',
      label: '仅指定成员可见',
    })
  })
})
