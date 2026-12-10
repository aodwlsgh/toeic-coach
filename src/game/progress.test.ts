import { describe, expect, it } from 'vitest'
import type { ChoiceQuestion } from '../content/types.ts'
import { goNext, startSession, submitAnswer, toBookmark, type AnswerRecord, type SessionState } from '../engine/session.ts'
import { createEmptySave, type SaveData } from '../storage/save.ts'
import {
  answerAndBookmark, applyAnswer, applyCompletion, applyWholeSession, bookmarkKey, createBookmark, finishBookmark, settleOnOpen,
} from './progress.ts'
import { XP } from './level.ts'

const q = (id: string): ChoiceQuestion => ({
  id, type: 'choice', level: 1, prompt: 'p', hint: 'h', explanation: 'e', question: id, choices: ['O', 'X'], answer: 0,
})
const now = new Date(2026, 11, 9, 20, 0)
const tomorrow = new Date(2026, 11, 10, 20, 0)
const right = { kind: 'choice' as const, index: 0 }
const wrong = { kind: 'choice' as const, index: 1 }

/** answers: true=맞힘, false=틀림 순서대로 풀어서 끝낸 세션 */
function play(ids: string[], answers: boolean[]): SessionState {
  let s = startSession(ids.map(q))
  for (const ok of answers) s = goNext(submitAnswer(s, ok ? right : wrong, now))
  return s
}

describe('보상 계산', () => {
  it('레슨 완벽하게 완료: 문제당 10 + 완료 20 + 만점 10, 연속 1일', () => {
    const { save, reward } = applyWholeSession(createEmptySave(now), 'lesson', 'L', play(['a', 'b'], [true, true]), now)
    expect(reward.xp).toBe(10 + 10 + 20 + 10)
    expect(save.xp).toBe(50)
    expect(save.daily.xp).toBe(50)
    expect(save.streak.count).toBe(1)
    expect(save.lessons.L.timesCompleted).toBe(1)
    expect(save.bookmarks).toEqual({})
  })
  it('틀렸다가 다시 맞히면 5 XP, 만점 보너스 없음', () => {
    const { reward } = applyWholeSession(createEmptySave(now), 'lesson', 'L', play(['a', 'b'], [false, true, true]), now)
    expect(reward.xp).toBe(10 + 5 + 20)
  })
  it('오늘의 퀘스트는 하루 한 번만 보너스 30', () => {
    const first = applyWholeSession(createEmptySave(now), 'quest', undefined, play(['a'], [true]), now)
    expect(first.reward.questCompletedNow).toBe(true)
    expect(first.reward.xp).toBe(10 + 20 + 10 + 30)
    const second = applyWholeSession(first.save, 'quest', undefined, play(['a'], [true]), now)
    expect(second.reward.questCompletedNow).toBe(false)
    expect(second.reward.xp).toBe(10 + 20 + 10)
  })
  it('틀리면 하트 -1, 0 아래로는 안 내려감', () => {
    let save: SaveData = { ...createEmptySave(now), hearts: 1 }
    const rec = { q: 'a', ok: false, at: '', retry: false }
    save = applyAnswer(save, rec, 'lesson', now).save
    expect(save.hearts).toBe(0)
    save = applyAnswer(save, rec, 'lesson', now).save
    expect(save.hearts).toBe(0)
  })
  it('하트 충전 퀘스트: 맞힌 만큼 하트 회복 (최대 5), 틀려도 하트 안 줄고 연속일에는 영향 없음', () => {
    const save = { ...createEmptySave(now), hearts: 0 }
    const r = applyWholeSession(save, 'recovery', undefined, play(['a', 'b', 'c'], [true, false, true, true]), now)
    expect(r.save.hearts).toBe(3)
    expect(r.reward.heartsGained).toBe(3)
    expect(r.save.streak.count).toBe(0)
  })
  it('레벨 업 감지', () => {
    const r = applyWholeSession(createEmptySave(now), 'quest', undefined, play(['a', 'b', 'c', 'd', 'e'], [true, true, true, true, true]), now)
    expect(r.reward.levelBefore).toBe(1)
    expect(r.reward.levelAfter).toBe(2)
  })
  it('날이 바뀌면 오늘 기록(퀘스트 완료, 오늘 XP)이 새로 시작', () => {
    const done = applyWholeSession(createEmptySave(now), 'quest', undefined, play(['a'], [true]), now).save
    const next = settleOnOpen(done, tomorrow).save
    expect(next.daily).toEqual({ day: '2026-12-10', questDone: false, xp: 0 })
    expect(next.streak.count).toBe(1)
  })
})

describe('책갈피와 바로 저장', () => {
  const qs = ['a', 'b', 'c', 'd'].map(q)
  const key = bookmarkKey('lesson', 'L')

  /** 레슨 시작 → n문제 맞힘 (문제마다 바로 저장) */
  function startAndAnswer(n: number) {
    let session = startSession(qs)
    let save = createBookmark(createEmptySave(now), 'lesson', 'L', toBookmark(session), now)
    for (let i = 0; i < n; i++) {
      session = submitAnswer(session, right, now)
      save = answerAndBookmark(save, key, session.records.at(-1)!, toBookmark(session), now)
      session = goNext(session)
    }
    return save
  }

  it('3문제 풀고 멈추면: 기록 3개, XP 30, 책갈피는 4번째 문제', () => {
    const save = startAndAnswer(3)
    expect(save.history).toHaveLength(3)
    expect(save.xp).toBe(30)
    expect(save.bookmarks[key].queue.map((x) => x.q)).toEqual(['d'])
    expect(save.bookmarks[key].firstTryCorrect).toBe(3)
    expect(save.lessons.L).toBeUndefined() // 아직 완료 아님
    expect(save.streak.count).toBe(0)
  })

  it('이어서 끝까지 풀면 완료 보너스와 전체 XP가 합쳐서 나옴', () => {
    let save = startAndAnswer(4)
    const result = finishBookmark(save, key, now)!
    save = result.save
    expect(result.reward.xp).toBe(40 + 20 + 10)
    expect(save.lessons.L.bestCorrect).toBe(4)
    expect(save.bookmarks[key]).toBeUndefined()
  })

  it('마지막 문제를 풀고 "계속"을 못 누른 채 앱이 꺼지면, 다음에 열 때 완료 처리', () => {
    const save = startAndAnswer(4)
    expect(save.bookmarks[key].queue).toEqual([])
    const opened = settleOnOpen(save, now).save
    expect(opened.lessons.L.timesCompleted).toBe(1)
    expect(opened.bookmarks[key]).toBeUndefined()
  })

  it('어제 시작한 오늘의 퀘스트 책갈피는 다음 날 버림, 레슨 책갈피는 유지', () => {
    let save = startAndAnswer(2)
    save = createBookmark(save, 'quest', undefined, toBookmark(startSession(qs)), now)
    const opened = settleOnOpen(save, tomorrow).save
    expect(opened.bookmarks.quest).toBeUndefined()
    expect(opened.bookmarks[key]).toBeDefined()
  })
})

describe('복습 계열 (리뷰 테스트 · 오답 다시 풀기)', () => {
  const now = new Date(2026, 11, 10, 12)
  const wrongRec: AnswerRecord = { q: 'x', ok: false, at: now.toISOString(), retry: false }
  const rightRec: AnswerRecord = { q: 'x', ok: true, at: now.toISOString(), retry: false }
  for (const kind of ['review', 'retry'] as const) {
    it(`${kind}: 틀려도 하트가 안 줄고, 맞히면 하트 +1 · XP 10`, () => {
      const base = { ...createEmptySave(now), hearts: 2 }
      expect(applyAnswer(base, wrongRec, kind, now).save.hearts).toBe(2)
      const r = applyAnswer(base, rightRec, kind, now)
      expect(r.save.hearts).toBe(3)
      expect(r.xp).toBe(XP.correct)
    })
    it(`${kind}: 끝까지 하면 완료 보너스와 연속 학습일 인정 (오늘의 퀘스트 완료는 아님)`, () => {
      const r = applyCompletion(createEmptySave(now), { kind, firstTryCorrect: 3, total: 3 }, now)
      expect(r.bonusXp).toBe(XP.lessonComplete + XP.perfectBonus)
      expect(r.save.streak.count).toBe(1)
      expect(r.save.daily.questDone).toBe(false)
    })
  }
  it('하트는 5개를 넘지 않음', () => {
    expect(applyAnswer({ ...createEmptySave(now), hearts: 5 }, rightRec, 'review', now).save.hearts).toBe(5)
  })
  it('책갈피 이름이 따로따로', () => {
    expect(bookmarkKey('review')).toBe('review')
    expect(bookmarkKey('retry')).toBe('retry')
  })
})
