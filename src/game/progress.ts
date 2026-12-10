// 게임 진행을 일기장(SaveData)에 반영하는 계산들. 화면과 분리해서 테스트할 수 있게 한다.
// 원칙: 문제를 하나 풀 때마다 바로 저장한다 (중간에 앱이 꺼져도 잃어버리지 않게).
import type { AnswerRecord, Bookmark, SessionState } from '../engine/session.ts'
import { addAnswers, completeLesson, MAX_HEARTS, type SaveData, type SavedBookmark } from '../storage/save.ts'
import { dayKey } from './day.ts'
import { levelInfo, XP } from './level.ts'
import { recordStudyDay, settleStreak, type StreakEvent } from './streak.ts'
import { shellsGained } from './shop.ts'

/**
 * lesson: 학습 지도의 레슨 / quest: 오늘의 퀘스트 / recovery: 하트 충전 퀘스트
 * review: 리뷰 테스트(복습 날이 된 문제) / retry: 오답노트 다시 풀기 / words: 단어장 뜻 맞히기
 * weak: 약점 리포트의 레슨별 약점 연습
 */
export type SessionKind = 'lesson' | 'quest' | 'recovery' | 'review' | 'retry' | 'words' | 'weak'

/** 복습 계열: 틀려도 하트가 줄지 않고, 맞히면 하트 +1 (최대 5개) */
export function isReviewKind(kind: SessionKind): boolean {
  return kind === 'recovery' || kind === 'review' || kind === 'retry' || kind === 'words' || kind === 'weak'
}

export type Reward = {
  xp: number
  levelBefore: number
  levelAfter: number
  heartsGained: number
  streakEvents: StreakEvent[]
  /** 오늘의 퀘스트를 이번에 처음 완료했는지 */
  questCompletedNow: boolean
  /** 이번 판에서 새로 모은 조개 (10 XP = 1개) */
  shells: number
}

/** 책갈피 이름: 퀘스트·하트 충전·리뷰·오답 다시 풀기·단어 퀴즈 각 1칸, 레슨마다 1칸, 약점 연습은 레슨마다 1칸 */
export function bookmarkKey(kind: SessionKind, lessonId?: string): string {
  if (kind === 'lesson') return `lesson:${lessonId}`
  if (kind === 'weak') return `weak:${lessonId}`
  return kind
}

/** 오늘 날짜가 아니면 오늘 기록을 새로 시작 */
function freshDaily(save: SaveData, today: string): SaveData['daily'] {
  return save.daily.day === today ? save.daily : { day: today, questDone: false, xp: 0 }
}

/** 문제 하나를 풀었을 때: 기록 저장, XP, 하트 */
export function applyAnswer(
  save: SaveData,
  record: AnswerRecord,
  kind: SessionKind,
  now: Date,
): { save: SaveData; xp: number; heartsChange: number } {
  const xp = !record.ok ? 0 : kind === 'recovery' ? XP.recoveryCorrect : record.retry ? XP.retryCorrect : XP.correct
  let hearts = save.hearts
  if (isReviewKind(kind) && record.ok) hearts = Math.min(MAX_HEARTS, hearts + 1)
  if (!isReviewKind(kind) && !record.ok) hearts = Math.max(0, hearts - 1)
  const daily = freshDaily(save, dayKey(now))
  return {
    save: { ...addAnswers(save, [record]), xp: save.xp + xp, hearts, daily: { ...daily, xp: daily.xp + xp } },
    xp,
    heartsChange: hearts - save.hearts,
  }
}

/**
 * 끝까지 했을 때: 완료 보너스, 레슨 완료 기록, 오늘의 퀘스트, 연속일.
 * 하트 충전은 보너스·연속일 없음. 리뷰·오답 다시 풀기는 "퀘스트"라서 완료 보너스와 연속일을 준다.
 */
export function applyCompletion(
  save: SaveData,
  params: { kind: SessionKind; lessonId?: string; firstTryCorrect: number; total: number },
  now: Date,
): { save: SaveData; bonusXp: number; streakEvents: StreakEvent[]; questCompletedNow: boolean } {
  const { kind, lessonId, firstTryCorrect, total } = params
  if (kind === 'recovery') return { save, bonusXp: 0, streakEvents: [], questCompletedNow: false }

  const today = dayKey(now)
  let next = save
  let daily = freshDaily(save, today)
  let bonusXp = XP.lessonComplete + (firstTryCorrect === total ? XP.perfectBonus : 0)
  let questCompletedNow = false

  if (kind === 'lesson' && lessonId) next = completeLesson(next, lessonId, firstTryCorrect, total, now)
  if (kind === 'quest' && !daily.questDone) {
    bonusXp += XP.questComplete
    daily = { ...daily, questDone: true }
    questCompletedNow = true
  }
  const { streak, events } = recordStudyDay(next.streak, today)
  next = { ...next, streak, xp: next.xp + bonusXp, daily: { ...daily, xp: daily.xp + bonusXp } }
  return { save: next, bonusXp, streakEvents: events, questCompletedNow }
}

/** 새로 시작할 때 책갈피 만들기 */
export function createBookmark(
  save: SaveData,
  kind: SessionKind,
  lessonId: string | undefined,
  bookmark: Bookmark,
  now: Date,
): SaveData {
  const saved: SavedBookmark = { ...bookmark, kind, lessonId, day: dayKey(now), xpAtStart: save.xp, xpEarned: 0, heartsGained: 0 }
  return { ...save, bookmarks: { ...save.bookmarks, [bookmarkKey(kind, lessonId)]: saved } }
}

/** 문제를 풀 때마다: 기록 저장 + 책갈피 갱신 */
export function answerAndBookmark(
  save: SaveData,
  key: string,
  record: AnswerRecord,
  sessionBookmark: Bookmark,
  now: Date,
): SaveData {
  const current = save.bookmarks[key]
  if (!current) return save
  const { save: next, xp, heartsChange } = applyAnswer(save, record, current.kind, now)
  const updated: SavedBookmark = {
    ...current,
    ...sessionBookmark,
    xpEarned: current.xpEarned + xp,
    heartsGained: current.heartsGained + Math.max(0, heartsChange),
  }
  return { ...next, bookmarks: { ...next.bookmarks, [key]: updated } }
}

/** 끝까지 풀었을 때: 완료 처리 + 책갈피 지우기 + 보상 정리 */
export function finishBookmark(save: SaveData, key: string, now: Date): { save: SaveData; reward: Reward } | null {
  const bm = save.bookmarks[key]
  if (!bm) return null
  const done = applyCompletion(save, { kind: bm.kind, lessonId: bm.lessonId, firstTryCorrect: bm.firstTryCorrect, total: bm.total }, now)
  const bookmarks = { ...done.save.bookmarks }
  delete bookmarks[key]
  const next = { ...done.save, bookmarks }
  return {
    save: next,
    reward: {
      xp: bm.xpEarned + done.bonusXp,
      levelBefore: levelInfo(bm.xpAtStart).level,
      levelAfter: levelInfo(next.xp).level,
      heartsGained: bm.heartsGained,
      streakEvents: done.streakEvents,
      questCompletedNow: done.questCompletedNow,
      shells: shellsGained(bm.xpAtStart, next.xp),
    },
  }
}

/**
 * 앱을 열 때/다시 볼 때:
 * - 빼먹은 날 처리(보호권), 오늘 기록 준비
 * - 마지막 문제까지 풀고 '계속'을 못 누른 채 꺼진 책갈피는 완료 처리
 * - 어제 만든 오늘의 퀘스트 책갈피는 버림 (퀘스트는 매일 새로)
 */
export function settleOnOpen(save: SaveData, now: Date): { save: SaveData; events: StreakEvent[] } {
  const today = dayKey(now)
  let next = save
  for (const [key, bm] of Object.entries(save.bookmarks)) {
    if (bm.queue.length === 0) {
      next = finishBookmark(next, key, now)?.save ?? next
    } else if (bm.kind === 'quest' && bm.day !== today) {
      const bookmarks = { ...next.bookmarks }
      delete bookmarks[key]
      next = { ...next, bookmarks }
    }
  }
  const { streak, events } = settleStreak(next.streak, today)
  const daily = freshDaily(next, today)
  if (streak === next.streak && daily === next.daily) return { save: next, events }
  return { save: { ...next, streak, daily }, events }
}

/** (테스트용) 세션 하나를 처음부터 끝까지 반영 */
export function applyWholeSession(
  save: SaveData,
  kind: SessionKind,
  lessonId: string | undefined,
  session: SessionState,
  now: Date,
): { save: SaveData; reward: Reward } {
  const key = bookmarkKey(kind, lessonId)
  let next = createBookmark(save, kind, lessonId, { queue: [], answeredCount: 0, firstTryCorrect: 0, total: session.total }, now)
  for (const record of session.records) {
    next = answerAndBookmark(next, key, record, { queue: [], answeredCount: 0, firstTryCorrect: session.firstTryCorrect, total: session.total }, now)
  }
  return finishBookmark(next, key, now)!
}
