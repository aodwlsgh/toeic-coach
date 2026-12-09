import { describe, expect, it } from 'vitest'
import type { ChoiceQuestion } from '../content/types.ts'
import type { AnswerRecord } from '../engine/session.ts'
import { buildDailyQuest, buildRecoveryQuest } from './quest.ts'

const q = (id: string): ChoiceQuestion => ({
  id, type: 'choice', level: 1, prompt: 'p', hint: 'h', explanation: 'e', question: id, choices: ['O', 'X'], answer: 0,
})
const rec = (id: string, ok: boolean, at: string): AnswerRecord => ({ q: id, ok, at, retry: false })
const pool = Array.from({ length: 30 }, (_, i) => q(`q${String(i).padStart(2, '0')}`))
const first = () => 0

describe('오늘의 퀘스트 문제 고르기', () => {
  it('기록이 없으면 앞에서부터 15개', () => {
    const quest = buildDailyQuest(pool, [], first)
    expect(quest).toHaveLength(15)
    expect(new Set(quest.map((x) => x.id)).size).toBe(15)
  })
  it('문제가 15개보다 적으면 있는 만큼만, 겹치지 않게', () => {
    const quest = buildDailyQuest(pool.slice(0, 10), [], first)
    expect(quest).toHaveLength(10)
    expect(new Set(quest.map((x) => x.id)).size).toBe(10)
  })
  it('최근에 틀린 문제가 복습으로 들어감 (최대 5개)', () => {
    const history = pool.slice(0, 8).map((x, i) => rec(x.id, false, `2026-12-0${i + 1}`))
    const ids = buildDailyQuest(pool, history, first).map((x) => x.id)
    // 가장 최근에 틀린 5개(q07~q03)는 꼭 들어감
    for (const id of ['q07', 'q06', 'q05', 'q04', 'q03']) expect(ids).toContain(id)
    // 나머지는 안 풀어 본 문제부터
    expect(ids).toContain('q08')
  })
  it('다시 맞힌 문제는 복습 대상이 아님', () => {
    const history = [rec('q00', false, '2026-12-01'), rec('q00', true, '2026-12-02')]
    const quest = buildDailyQuest(pool.slice(0, 20), history, first)
    // q00은 이미 맞혔으니 안 풀어 본 문제(19개) 다음 순서
    expect(quest.slice(0, 15).map((x) => x.id)).not.toContain('q00')
  })
})

describe('하트 충전 퀘스트', () => {
  it('틀린 문제 먼저, 5개', () => {
    const history = [rec('q10', false, '2026-12-01'), rec('q20', false, '2026-12-02'), rec('q05', true, '2026-12-01')]
    const ids = buildRecoveryQuest(pool, history).map((x) => x.id)
    expect(ids).toHaveLength(5)
    expect(ids.slice(0, 3)).toEqual(['q20', 'q10', 'q05'])
  })
})
