// 수준 진단 테스트: 1단계 레슨마다 한 문제씩 풀어서, 이미 아는 유닛은 건너뛸 수 있게 열어 준다.
// - 유닛의 문제를 모두 맞혀야 그 유닛을 "건너뛰기 가능"으로 연다 (찍어서 통과하기 어렵게)
// - 건너뛴 레슨은 열리기만 할 뿐 "완료(⭐)"는 아니다. 단계 완료 선물은 레슨을 직접 끝내야 받는다
// - 진단 테스트 기록은 오답노트·복습·약점 리포트에 넣지 않는다 (설명을 보기 전에 푼 문제라서)
import type { Lesson, Question } from '../content/types.ts'

export type PlacementUnit = { id: string; title: string; lessons: Lesson[] }

/** 레슨 하나에서 진단 문제 하나 고르기: 가장 어려운 단계 중 듣기가 아닌 첫 문제 (없으면 첫 문제) */
export function placementQuestionOf(lesson: Lesson): Question | undefined {
  const top = Math.max(...lesson.questions.map((q) => q.level))
  const hardest = lesson.questions.filter((q) => q.level === top)
  return hardest.find((q) => q.type !== 'listen') ?? hardest[0]
}

/** 유닛에서 진단할 문제: 레슨마다 한 문제 (이야기 레슨은 빼고) */
function unitQuestions(u: PlacementUnit): Question[] {
  return u.lessons
    .filter((l) => !l.story)
    .map(placementQuestionOf)
    .filter((q): q is Question => q !== undefined)
}

/** 진단 테스트 문제: 유닛 순서대로, 레슨마다 한 문제 (이야기 레슨 제외) */
export function buildPlacementTest(units: PlacementUnit[]): Question[] {
  return units.flatMap(unitQuestions)
}

export type PlacementOutcome = {
  units: { id: string; title: string; passed: boolean }[]
  /** 건너뛸 수 있게 열어 줄 레슨 id */
  lessons: string[]
}

/** results: 문제 id → 맞혔는지. warmup: 유닛을 하나라도 통과하면 함께 여는 레슨 (맛보기) */
export function placementOutcome(units: PlacementUnit[], results: Record<string, boolean>, warmup: string[] = []): PlacementOutcome {
  const out: PlacementOutcome = { units: [], lessons: [] }
  for (const u of units) {
    const qs = unitQuestions(u)
    const passed = qs.length > 0 && qs.every((q) => results[q.id] === true)
    out.units.push({ id: u.id, title: u.title, passed })
    if (passed) out.lessons.push(...u.lessons.map((l) => l.id))
  }
  if (out.lessons.length > 0) out.lessons.unshift(...warmup)
  return out
}
