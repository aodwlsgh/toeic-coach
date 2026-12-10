import { describe, expect, it } from 'vitest'
import type { Lesson, Question } from '../content/types.ts'
import { buildPlacementTest, placementOutcome, placementQuestionOf, type PlacementUnit } from './placement.ts'

const q = (id: string, level: 1 | 2, type: Question['type'] = 'choice'): Question =>
  ({ id, level, type, prompt: '', hint: '', explanation: '', question: 'x', choices: ['a', 'b'], answer: 0 }) as Question
const lesson = (id: string, qs: Question[]): Lesson => ({ id, title: id, intro: '', questions: qs })

const units: PlacementUnit[] = [
  { id: 'u1', title: '유닛1', lessons: [lesson('a', [q('a1', 1), q('a2', 2, 'listen'), q('a3', 2)]), lesson('b', [q('b1', 2, 'listen')])] },
  { id: 'u2', title: '유닛2', lessons: [lesson('c', [q('c1', 1), q('c2', 2)])] },
]

describe('수준 진단 테스트', () => {
  it('레슨마다 가장 어려운 단계의 듣기가 아닌 첫 문제, 없으면 듣기 문제', () => {
    expect(placementQuestionOf(units[0].lessons[0])?.id).toBe('a3')
    expect(placementQuestionOf(units[0].lessons[1])?.id).toBe('b1')
    expect(buildPlacementTest(units).map((x) => x.id)).toEqual(['a3', 'b1', 'c2'])
  })

  it('유닛의 문제를 모두 맞혀야 그 유닛 레슨을 연다 + 맛보기도 함께', () => {
    const r = placementOutcome(units, { a3: true, b1: false, c2: true }, ['sample'])
    expect(r.units.map((u) => u.passed)).toEqual([false, true])
    expect(r.lessons).toEqual(['sample', 'c'])
  })

  it('하나도 통과 못 하면 아무것도 열지 않음 (맛보기도)', () => {
    expect(placementOutcome(units, {}, ['sample']).lessons).toEqual([])
  })
})

describe('수준 진단 테스트와 이야기 레슨', () => {
  it('이야기 레슨은 진단 문제에서 빼지만, 유닛을 통과하면 함께 열림', () => {
    const storyLesson: Lesson = { ...lesson('s', [q('s1', 2)]), story: { title: 't', picture: '📖', lines: [{ en: 'Hi.', ko: '안녕.' }] } }
    const u: PlacementUnit[] = [{ id: 'u', title: 'u', lessons: [lesson('a', [q('a1', 2)]), storyLesson] }]
    expect(buildPlacementTest(u).map((x) => x.id)).toEqual(['a1'])
    expect(placementOutcome(u, { a1: true }).lessons).toEqual(['a', 's'])
  })
})
