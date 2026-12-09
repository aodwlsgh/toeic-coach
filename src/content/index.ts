// content/ 폴더의 JSON 파일을 앱으로 불러온다.
// 새 레슨 파일을 content/lessons/ 에 넣으면 자동으로 포함된다.
import coachJson from '../../content/coach.json'
import type { CoachLines, Lesson } from './types.ts'

const lessonFiles = import.meta.glob<Lesson>('../../content/lessons/*.json', { eager: true, import: 'default' })

export const lessons: Lesson[] = Object.values(lessonFiles)
export const coach: CoachLines = coachJson

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
