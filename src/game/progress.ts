// 게임 진행을 일기장(SaveData)에 반영하는 계산들. 화면과 분리해서 테스트할 수 있게 한다.
import type { SessionState } from '../engine/session.ts'
import { addAnswers, completeLesson, MAX_HEARTS, type SaveData } from '../storage/save.ts'
import { dayKey } from './day.ts'
import { levelInfo, XP } from './level.ts'
import { recordStudyDay, settleStreak, type StreakEvent } from './streak.ts'

export type SessionKind = 'lesson' | 'quest' | 'recovery'

export type Reward = {
  xp: number
  levelBefore: number
  levelAfter: number
  heartsGained: number
  streakEvents: StreakEvent[]
  /** 오늘의 퀘스트를 이번에 처음 완료했는지 */
  questCompletedNow: boolean
}

/** 오늘 날짜가 아니면 오늘 기록을 새로 시작 */
function freshDaily(save: SaveData, today: string): SaveData['daily'] {
  return save.daily.day === today ? save.daily : { day: today, questDone: false, xp: 0 }
}

/** 앱을 열 때/다시 볼 때: 빼먹은 날 처리 + 오늘 기록 준비 */
export function settleOnOpen(save: SaveData, now: Date): { save: SaveData; events: StreakEvent[] } {
  const today = dayKey(now)
  const { streak, events } = settleStreak(save.streak, today)
  const daily = freshDaily(save, today)
  if (streak === save.streak && daily === save.daily) return { save, events }
  return { save: { ...save, streak, daily }, events }
}

export function loseHeart(save: SaveData): SaveData {
  return { ...save, hearts: Math.max(0, save.hearts - 1) }
}

/** 문제 풀이 기록으로 얻은 XP (하트 충전 퀘스트는 조금만) */
export function xpFromRecords(session: SessionState, kind: SessionKind): number {
  return session.records.reduce((sum, r) => {
    if (!r.ok) return sum
    if (kind === 'recovery') return sum + XP.recoveryCorrect
    return sum + (r.retry ? XP.retryCorrect : XP.correct)
  }, 0)
}

/**
 * 레슨/퀘스트가 끝났을 때(또는 중간에 그만뒀을 때) 보상을 계산해 일기장에 반영한다.
 * - completed=false(중간 그만두기/하트 0): 푼 문제 기록과 문제당 XP만. 완료 보너스·연속일 없음
 */
export function applySession(
  save: SaveData,
  params: { kind: SessionKind; lessonId?: string; session: SessionState; completed: boolean },
  now: Date,
): { save: SaveData; reward: Reward } {
  const { kind, lessonId, session, completed } = params
  const today = dayKey(now)
  let next = addAnswers(save, session.records)
  let daily = freshDaily(next, today)

  let xp = xpFromRecords(session, kind)
  let streakEvents: StreakEvent[] = []
  let questCompletedNow = false
  let heartsGained = 0

  if (kind === 'recovery') {
    // 하트 충전: 맞힌 문제 하나당 하트 1개
    const correct = session.records.filter((r) => r.ok).length
    const hearts = Math.min(MAX_HEARTS, next.hearts + correct)
    heartsGained = hearts - next.hearts
    next = { ...next, hearts }
  }

  if (completed) {
    if (kind !== 'recovery') {
      xp += XP.lessonComplete
      if (session.firstTryCorrect === session.total) xp += XP.perfectBonus
    }
    if (kind === 'lesson' && lessonId) {
      next = completeLesson(next, lessonId, session.firstTryCorrect, session.total, now)
    }
    if (kind === 'quest' && !daily.questDone) {
      xp += XP.questComplete
      daily = { ...daily, questDone: true }
      questCompletedNow = true
    }
    if (kind !== 'recovery') {
      const result = recordStudyDay(next.streak, today)
      next = { ...next, streak: result.streak }
      streakEvents = result.events
    }
  }

  const levelBefore = levelInfo(save.xp).level
  next = { ...next, xp: next.xp + xp, daily: { ...daily, xp: daily.xp + xp } }
  return {
    save: next,
    reward: { xp, levelBefore, levelAfter: levelInfo(next.xp).level, heartsGained, streakEvents, questCompletedNow },
  }
}
