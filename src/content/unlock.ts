import type { Lesson } from './types.ts'

/**
 * 열려 있는 레슨: 이미 끝낸 레슨 + 아직 안 끝낸 레슨 중 맨 앞의 하나.
 * (나중에 앞쪽에 새 레슨이 끼어들어도, 이미 끝낸 레슨은 계속 열려 있게)
 */
export function openLessons(completed: Set<string>, order: Lesson[]): Set<string> {
  const open = new Set<string>()
  let nextAdded = false
  for (const lesson of order) {
    if (completed.has(lesson.id)) open.add(lesson.id)
    else if (!nextAdded) {
      open.add(lesson.id)
      nextAdded = true
    }
  }
  return open
}
