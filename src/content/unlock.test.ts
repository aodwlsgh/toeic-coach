import { describe, expect, it } from 'vitest'
import { openLessons as unlockedLessonIds } from './unlock.ts'
import type { Lesson } from './types.ts'

const L = (id: string) => ({ id, title: id, intro: 'i', questions: [] }) as Lesson

describe('레슨 열림 규칙', () => {
  const order = [L('a'), L('b'), L('c')]
  it('처음에는 첫 레슨만', () => expect([...unlockedLessonIds(new Set(), order)]).toEqual(['a']))
  it('끝낸 레슨 + 다음 하나', () => expect([...unlockedLessonIds(new Set(['a']), order)]).toEqual(['a', 'b']))
  it('앞에 새 레슨이 끼어들어도 끝낸 레슨은 계속 열림', () => {
    const withNew = [L('new'), ...order]
    expect([...unlockedLessonIds(new Set(['a', 'b']), withNew)].sort()).toEqual(['a', 'b', 'new'])
  })
})
