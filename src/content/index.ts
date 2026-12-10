// content/ 폴더의 JSON 파일을 앱으로 불러온다.
// 새 레슨 파일을 content/lessons/ 에 넣으면 자동으로 포함된다.
import coachJson from '../../content/coach.json'
import curriculumJson from '../../content/curriculum.json'
import type { CoachLines, Curriculum, Lesson, Question } from './types.ts'
import { openLessons } from './unlock.ts'

const lessonFiles = import.meta.glob<Lesson>('../../content/lessons/*.json', { eager: true, import: 'default' })

export const lessons: Lesson[] = Object.values(lessonFiles)
export const coach: CoachLines = coachJson
export const curriculum: Curriculum = curriculumJson

/** 학습 지도 순서대로 늘어놓은 레슨 목록 */
export const lessonsInOrder: Lesson[] = curriculum.stages.flatMap((s) =>
  s.units.flatMap((u) => u.lessons.map((id) => lessons.find((l) => l.id === id)!)),
)

/** 열려 있는 레슨: 이미 끝낸 레슨 + 아직 안 끝낸 레슨 중 맨 앞의 하나 */
export function unlockedLessonIds(completed: Set<string>): Set<string> {
  return openLessons(completed, lessonsInOrder)
}

/** 레슨 id로 그 레슨 찾기 + 문제 id로 그 문제가 들어 있는 레슨 찾기 */
export const lessonOfQuestion = new Map(lessons.flatMap((l) => l.questions.map((q) => [q.id, l] as const)))

/** 열린 레슨들의 모든 문제 (퀘스트에 쓰임) */
export function questionPool(completed: Set<string>): Question[] {
  const open = unlockedLessonIds(completed)
  return lessonsInOrder.filter((l) => open.has(l.id)).flatMap((l) => l.questions)
}

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
