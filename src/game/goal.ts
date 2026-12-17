// 목표 고르기: 토익 600~700 (기본) 또는 토익 800~900.
// 800~900을 고르면 학습 지도에 고급 단계(goal: 900)가 생기고, 도전 모의고사(hard)를 먼저 본다.
import type { CourseLevel } from '../content/course.ts'
import type { MockTest } from '../content/mock.ts'
import type { Curriculum } from '../content/types.ts'
import type { SaveData } from '../storage/save.ts'

export type Goal = 600 | 900

export const GOALS: Record<Goal, { label: string; short: string; desc: string }> = {
  600: { label: '토익 600~700', short: '토익 600', desc: '영어 뼈대부터 토익 입문까지 (1~5단계)' },
  900: { label: '토익 800~900', short: '토익 900', desc: '고급 문법·어휘·독해와 도전 모의고사까지 (1~7단계)' },
}

export const GOAL_IDS: Goal[] = [600, 900]

/** 지금 고른 목표 (고르지 않았으면 600) */
export function goalOf(save: SaveData): Goal {
  return save.settings.goal === 900 ? 900 : 600
}

/** 목표에 맞는 학습 지도: 목표보다 높은 단계(goal)는 뺀다 */
export function curriculumFor(curriculum: Curriculum, goal: Goal): Curriculum {
  return { ...curriculum, stages: curriculum.stages.filter((s) => (s.goal ?? 600) <= goal) }
}

/** 목표에 맞는 단어 코스: 목표보다 높은 단계(goal)는 뺀다 */
export function courseLevelsFor(levels: CourseLevel[], goal: Goal): CourseLevel[] {
  return levels.filter((l) => (l.goal ?? 600) <= goal)
}

/** 목표에 맞는 모의고사: 600이면 기본 회차만, 900이면 도전 회차를 먼저 + 기본 회차 */
export function mockTestsFor(tests: MockTest[], goal: Goal): MockTest[] {
  const basic = tests.filter((t) => !t.hard)
  return goal === 900 ? [...tests.filter((t) => t.hard), ...basic] : basic
}
