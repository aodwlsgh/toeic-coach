import { describe, expect, it } from 'vitest'
import type { ChoiceQuestion } from '../content/types.ts'
import { currentQuestion, goNext, progress, startSession, submitAnswer } from './session.ts'

const q = (id: string): ChoiceQuestion => ({
  id, type: 'choice', level: 1, prompt: 'p', hint: 'h', explanation: 'e', question: id, choices: ['O', 'X'], answer: 0,
})
const right = { kind: 'choice' as const, index: 0 }
const wrong = { kind: 'choice' as const, index: 1 }
const now = new Date('2026-12-09T10:00:00Z')

describe('레슨 진행', () => {
  it('모두 맞히면 문제 수만큼 풀고 끝남', () => {
    let s = startSession([q('a'), q('b')])
    expect(progress(s)).toBe(0)
    s = goNext(submitAnswer(s, right, now))
    expect(progress(s)).toBe(0.5)
    s = goNext(submitAnswer(s, right, now))
    expect(s.finished).toBe(true)
    expect(s.firstTryCorrect).toBe(2)
    expect(s.records.map((r) => r.ok)).toEqual([true, true])
  })

  it('틀린 문제는 맨 끝에 한 번 더 나옴', () => {
    let s = startSession([q('a'), q('b')])
    s = goNext(submitAnswer(s, wrong, now))
    expect(currentQuestion(s)?.id).toBe('b')
    s = goNext(submitAnswer(s, right, now))
    expect(currentQuestion(s)?.id).toBe('a')
    s = goNext(submitAnswer(s, right, now))
    expect(s.finished).toBe(true)
    expect(s.firstTryCorrect).toBe(1)
    expect(s.records).toEqual([
      { q: 'a', ok: false, at: now.toISOString(), retry: false },
      { q: 'b', ok: true, at: now.toISOString(), retry: false },
      { q: 'a', ok: true, at: now.toISOString(), retry: true },
    ])
  })

  it('다시 나온 문제를 또 틀려도 무한 반복하지 않음', () => {
    let s = startSession([q('a')])
    s = goNext(submitAnswer(s, wrong, now))
    s = goNext(submitAnswer(s, wrong, now))
    expect(s.finished).toBe(true)
    expect(s.firstTryCorrect).toBe(0)
  })

  it('진행률: 틀리면 다시 나올 문제만큼 분모가 늘어남', () => {
    let s = startSession([q('a'), q('b')])
    s = submitAnswer(s, wrong, now)
    expect(progress(s)).toBeCloseTo(1 / 3)
    s = goNext(s)
    expect(progress(s)).toBeCloseTo(1 / 3)
  })

  it('확인을 두 번 눌러도 한 번만 기록됨', () => {
    let s = startSession([q('a')])
    s = submitAnswer(s, right, now)
    s = submitAnswer(s, wrong, now)
    expect(s.records).toHaveLength(1)
    expect(s.lastCorrect).toBe(true)
  })
})
