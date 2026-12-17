import type { Lesson } from './types.ts'

/**
 * 열려 있는 레슨: 이미 끝낸 레슨 + 하던 중인 레슨(책갈피) + 아직 안 끝낸 레슨 중 맨 앞의 하나.
 * (나중에 앞쪽에 새 레슨이 끼어들어도, 끝냈거나 하던 중인 레슨은 계속 열려 있게)
 */
export function openLessons(completed: Set<string>, order: Lesson[], inProgress: Set<string> = new Set()): Set<string> {
  const open = new Set<string>()
  let nextAdded = false
  for (const lesson of order) {
    if (completed.has(lesson.id) || inProgress.has(lesson.id)) open.add(lesson.id)
    if (completed.has(lesson.id)) continue
    if (!nextAdded) {
      open.add(lesson.id)
      nextAdded = true
    }
  }
  return open
}

/**
 * 오늘의 퀘스트·복습에 쓸 레슨: 열린 레슨 중 "시작해 본" 레슨만 (설명 카드를 먼저 보게).
 * 시작해 본 레슨 = 끝냈거나, 문제를 하나라도 풀었거나, 책갈피가 있는 레슨.
 * 하나도 없으면(완전 처음) 맨 앞 열린 레슨 하나.
 */
export function questLessons(order: Lesson[], open: Set<string>, started: Set<string>): Lesson[] {
  const picked = order.filter((l) => open.has(l.id) && started.has(l.id))
  if (picked.length > 0) return picked
  const first = order.find((l) => open.has(l.id))
  return first ? [first] : []
}
