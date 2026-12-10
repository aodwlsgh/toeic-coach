import { describe, expect, it } from 'vitest'
import type { ChoiceQuestion, Level } from '../content/types.ts'
import type { AnswerRecord } from '../engine/session.ts'
import { buildDailyQuest, buildRecoveryQuest, buildReviewQuest, buildWrongRetryQuest, difficultyFor, difficultyLabel } from './quest.ts'

const q = (id: string, level: Level = 1): ChoiceQuestion => ({
  id, type: 'choice', level, prompt: 'p', hint: 'h', explanation: 'e', question: id, choices: ['O', 'X'], answer: 0,
})
/** 'YYYY-MM-DD' 낮 12시 기록 */
const rec = (id: string, ok: boolean, day: string, retry = false): AnswerRecord => ({
  q: id, ok, at: new Date(`${day}T12:00:00`).toISOString(), retry,
})
const pool = Array.from({ length: 30 }, (_, i) => q(`q${String(i).padStart(2, '0')}`))
const first = () => 0
const TODAY = '2026-12-10'

describe('오늘의 퀘스트 문제 고르기', () => {
  it('기록이 없으면 앞에서부터 15개', () => {
    const quest = buildDailyQuest(pool, [], first, TODAY)
    expect(quest).toHaveLength(15)
    expect(new Set(quest.map((x) => x.id)).size).toBe(15)
  })
  it('문제가 15개보다 적으면 있는 만큼만, 겹치지 않게', () => {
    const quest = buildDailyQuest(pool.slice(0, 10), [], first, TODAY)
    expect(quest).toHaveLength(10)
    expect(new Set(quest.map((x) => x.id)).size).toBe(10)
  })
  it('복습 날이 된 문제가 들어감 (최대 5개)', () => {
    // 8개를 어제 틀림 → 오늘 복습 날
    const history = pool.slice(0, 8).map((x) => rec(x.id, false, '2026-12-09'))
    const ids = buildDailyQuest(pool, history, first, TODAY).map((x) => x.id)
    expect(ids.filter((id) => Number(id.slice(1)) < 8)).toHaveLength(5)
    expect(ids).toContain('q08') // 나머지는 안 풀어 본 문제
  })
  it('아직 복습 날이 아닌 문제는 복습으로 넣지 않음', () => {
    const history = [rec('q00', false, TODAY)] // 오늘 틀림 → 내일 복습
    const ids = buildDailyQuest(pool.slice(0, 20), history, first, TODAY).map((x) => x.id)
    expect(ids).not.toContain('q00')
  })
})

describe('난이도 자동 조절', () => {
  const mixed = [q('e1', 1), q('h1', 3), q('m1', 2), q('e2', 1), q('h2', 3)]
  const answers = (ok: number, total: number) =>
    Array.from({ length: total }, (_, i) => rec(`z${i}`, i < ok, '2026-12-01'))
  it('5문제 미만이면 보통 (커리큘럼 순서 그대로)', () => {
    expect(difficultyFor(answers(3, 3)).level).toBe('normal')
    expect(buildDailyQuest(mixed, answers(3, 3), first, TODAY).map((x) => x.id)).toEqual(['e1', 'h1', 'm1', 'e2', 'h2'])
  })
  it('정답률 85% 이상이면 어려운 문제 먼저', () => {
    expect(difficultyFor(answers(18, 20))).toEqual({ level: 'harder', rate: 0.9 })
    expect(buildDailyQuest(mixed, answers(18, 20), first, TODAY).map((x) => x.id)).toEqual(['h1', 'h2', 'm1', 'e1', 'e2'])
  })
  it('정답률 60% 미만이면 쉬운 문제 먼저', () => {
    expect(difficultyFor(answers(10, 20)).level).toBe('easier')
    expect(buildDailyQuest(mixed, answers(10, 20), first, TODAY).map((x) => x.id)).toEqual(['e1', 'e2', 'm1', 'h1', 'h2'])
  })
  it('다시 도전(retry) 기록은 정답률에 넣지 않음', () => {
    const history = [...answers(5, 5), ...Array.from({ length: 10 }, () => rec('x', false, '2026-12-01', true))]
    expect(difficultyFor(history)).toEqual({ level: 'harder', rate: 1 })
  })
})

describe('복습 퀘스트와 오답노트 다시 풀기', () => {
  it('복습 퀘스트: 날짜가 된 문제만', () => {
    const history = [rec('q01', false, '2026-12-09'), rec('q02', true, '2026-12-09'), rec('q03', false, TODAY)]
    expect(buildReviewQuest(pool, history, TODAY).map((x) => x.id)).toEqual(['q01'])
  })
  it('오답노트 다시 풀기: 같은 판 다시 도전에서만 맞힌 문제는 포함', () => {
    const history = [rec('q01', false, '2026-12-09'), rec('q01', true, '2026-12-09', true)]
    expect(buildWrongRetryQuest(pool, history).map((x) => x.id)).toEqual(['q01'])
  })
  it('오답노트 다시 풀기: 아직 못 맞힌 문제, 최근에 틀린 것부터', () => {
    const history = [rec('q01', false, '2026-12-08'), rec('q02', false, '2026-12-09'), rec('q03', false, '2026-12-07'), rec('q03', true, '2026-12-08')]
    expect(buildWrongRetryQuest(pool, history).map((x) => x.id)).toEqual(['q02', 'q01'])
  })
})

describe('하트 충전 퀘스트', () => {
  it('복습 날이 된 문제 → 약한 문제 순서로 5개', () => {
    const history = [rec('q10', false, '2026-12-08'), rec('q20', false, TODAY), rec('q05', true, TODAY)]
    const ids = buildRecoveryQuest(pool, history, TODAY).map((x) => x.id)
    expect(ids).toHaveLength(5)
    // q10: 복습 날 지남 / q20: 0번 칸(약함) / q05: 1번 칸
    expect(ids.slice(0, 3)).toEqual(['q10', 'q20', 'q05'])
  })
})

describe('difficultyLabel', () => {
  it('기록이 적으면 보통 + 안내', () => {
    expect(difficultyLabel({ level: 'normal', rate: null })).toEqual({
      icon: '🙂',
      name: '보통',
      note: '5문제를 풀면 난이도가 맞춰져요',
    })
  })
  it('정답률과 응원 문구', () => {
    expect(difficultyLabel({ level: 'easier', rate: 0.5 }).note).toBe('최근 정답률 50% · 기초부터 탄탄하게!')
    expect(difficultyLabel({ level: 'harder', rate: 0.9 })).toMatchObject({ icon: '🔥', name: '어렵게' })
  })
})
