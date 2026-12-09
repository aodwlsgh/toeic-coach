// 오늘의 퀘스트와 하트 충전 퀘스트에 낼 문제를 고른다.
import type { Question } from '../content/types.ts'
import type { AnswerRecord } from '../engine/session.ts'
import type { Random } from '../engine/grade.ts'

export const DAILY_QUEST_SIZE = 15
export const REVIEW_IN_QUEST = 5
export const RECOVERY_QUEST_SIZE = 5

type Seen = { lastAt: string; lastOk: boolean }

function lastSeen(history: AnswerRecord[]): Map<string, Seen> {
  const map = new Map<string, Seen>()
  for (const r of history) map.set(r.q, { lastAt: r.at, lastOk: r.ok })
  return map
}

/** 마지막으로 틀린 문제들 (최근에 틀린 것부터) */
function recentlyWrong(pool: Question[], seen: Map<string, Seen>): Question[] {
  return pool
    .filter((q) => seen.get(q.id)?.lastOk === false)
    .sort((a, b) => seen.get(b.id)!.lastAt.localeCompare(seen.get(a.id)!.lastAt))
}

/** 오래전에 푼 것부터 */
function oldestSeenFirst(pool: Question[], seen: Map<string, Seen>): Question[] {
  return pool
    .filter((q) => seen.has(q.id))
    .sort((a, b) => seen.get(a.id)!.lastAt.localeCompare(seen.get(b.id)!.lastAt))
}

function takeUnique(groups: Question[][], size: number): Question[] {
  const out: Question[] = []
  const used = new Set<string>()
  for (const group of groups) {
    for (const q of group) {
      if (out.length >= size) return out
      if (used.has(q.id)) continue
      used.add(q.id)
      out.push(q)
    }
  }
  return out
}

/** 복습 문제를 새 문제 사이사이에 섞는다 */
function interleave(fresh: Question[], review: Question[], random: Random): Question[] {
  const out = [...fresh]
  for (const q of review) {
    const at = Math.floor(random() * (out.length + 1))
    out.splice(at, 0, q)
  }
  return out
}

/**
 * 오늘의 퀘스트: 복습(틀렸던 문제) 최대 5개 + 안 풀어 본 문제 + 오래전에 푼 문제, 합쳐서 최대 15개.
 * pool은 지금 열려 있는 레슨들의 문제 (커리큘럼 순서).
 */
export function buildDailyQuest(
  pool: Question[],
  history: AnswerRecord[],
  random: Random,
  size = DAILY_QUEST_SIZE,
): Question[] {
  const seen = lastSeen(history)
  const review = recentlyWrong(pool, seen).slice(0, REVIEW_IN_QUEST)
  const reviewIds = new Set(review.map((q) => q.id))
  const unseen = pool.filter((q) => !seen.has(q.id))
  const old = oldestSeenFirst(pool, seen).filter((q) => !reviewIds.has(q.id))
  const fresh = takeUnique([unseen, old], size - review.length)
  return interleave(fresh, review, random)
}

/** 하트 충전 퀘스트: 틀렸던 문제 먼저, 모자라면 오래전에 푼 문제, 그래도 모자라면 아무 문제 */
export function buildRecoveryQuest(pool: Question[], history: AnswerRecord[], size = RECOVERY_QUEST_SIZE): Question[] {
  const seen = lastSeen(history)
  return takeUnique([recentlyWrong(pool, seen), oldestSeenFirst(pool, seen), pool], size)
}
