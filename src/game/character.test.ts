import { describe, expect, it } from 'vitest'
import { createEmptySave } from '../storage/save.ts'
import { characterOf, coachSay } from './character.ts'

describe('코치 캐릭터', () => {
  it('기본은 달콩이, 고르면 쮸리', () => {
    const s = createEmptySave(new Date())
    expect(characterOf(s)).toBe('otter')
    expect(characterOf({ ...s, settings: { ...s.settings, character: 'dog' } })).toBe('dog')
  })
  it('쮸리를 고르면 말 속의 이름과 이모지가 바뀐다', () => {
    expect(coachSay('좋아요! 달콩이가 신났어요 🦦', 'dog')).toBe('좋아요! 쮸리가 신났어요 🐶')
    expect(coachSay('달콩이랑 토익 600까지!', 'dog')).toBe('쮸리랑 토익 600까지!')
    expect(coachSay('달콩이가 알려 줄게요', 'otter')).toBe('달콩이가 알려 줄게요')
  })
  it('쮸리를 고르면 조개도 뼈다귀가 된다', () => {
    expect(coachSay('정답이에요! 조개 하나 획득! 🐚', 'dog')).toBe('정답이에요! 뼈다귀 하나 획득! 🦴')
    expect(coachSay('조개 상점', 'otter')).toBe('조개 상점')
  })
})
