// content/ 폴더의 JSON 파일을 앱으로 불러온다.
// 새 레슨 파일을 content/lessons/ 에 넣으면 자동으로 포함된다.
import coachJson from '../../content/coach.json'
import curriculumJson from '../../content/curriculum.json'
import type { CoachLines, Curriculum, Lesson, Question } from './types.ts'

const lessonFiles = import.meta.glob<Lesson>('../../content/lessons/*.json', { eager: true, import: 'default' })

export const lessons: Lesson[] = Object.values(lessonFiles)
export const coach: CoachLines = coachJson
export const curriculum: Curriculum = curriculumJson

/** 학습 지도 순서대로 늘어놓은 레슨 목록 */
export const lessonsInOrder: Lesson[] = curriculum.stages.flatMap((s) =>
  s.units.flatMap((u) => u.lessons.map((id) => lessons.find((l) => l.id === id)!)),
)

/**
 * 열려 있는 레슨: 앞 레슨을 끝내야 다음 레슨이 열린다.
 * 첫 번째 레슨은 항상 열려 있다.
 */
export function unlockedLessonIds(completed: Set<string>): Set<string> {
  const open = new Set<string>()
  for (const lesson of lessonsInOrder) {
    open.add(lesson.id)
    if (!completed.has(lesson.id)) break
  }
  return open
}

/** 열린 레슨들의 모든 문제 (퀘스트에 쓰임) */
export function questionPool(completed: Set<string>): Question[] {
  const open = unlockedLessonIds(completed)
  return lessonsInOrder.filter((l) => open.has(l.id)).flatMap((l) => l.questions)
}

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
