import { describe, expect, it } from 'vitest'
import { createEmptySave } from '../storage/save.ts'
import type { MockTest } from '../content/mock.ts'
import type { Curriculum } from '../content/types.ts'
import { courseLevelsFor, curriculumFor, goalOf, mockTestsFor } from './goal.ts'
import { bandFor, bandSteps } from './mock.ts'

const cur: Curriculum = {
  stages: [
    { id: 'stage1', title: '1단계', units: [] },
    { id: 'stage6', title: '6단계', goal: 900, units: [] },
  ],
}
const t = (id: string, hard?: boolean): MockTest => ({ id, title: id, ...(hard ? { hard } : {}), questions: [] })

describe('목표 고르기', () => {
  it('기본은 600, 고르면 900', () => {
    const s = createEmptySave(new Date())
    expect(goalOf(s)).toBe(600)
    expect(goalOf({ ...s, settings: { ...s.settings, goal: 900 } })).toBe(900)
  })
  it('600이면 고급 단계가 안 보이고, 900이면 보인다', () => {
    expect(curriculumFor(cur, 600).stages.map((s) => s.id)).toEqual(['stage1'])
    expect(curriculumFor(cur, 900).stages.map((s) => s.id)).toEqual(['stage1', 'stage6'])
  })
  it('600이면 토익 800+ 단어 코스가 안 보이고, 900이면 보인다', () => {
    const levels = [{ id: 'toeic', title: 't', desc: '', words: [] }, { id: 'toeic800', title: 't8', desc: '', goal: 900, words: [] }]
    expect(courseLevelsFor(levels, 600).map((l) => l.id)).toEqual(['toeic'])
    expect(courseLevelsFor(levels, 900).map((l) => l.id)).toEqual(['toeic', 'toeic800'])
  })
  it('900이면 도전 모의고사를 먼저, 600이면 기본 회차만', () => {
    const tests = [t('mock1'), t('mock2'), t('mockc1', true)]
    expect(mockTestsFor(tests, 600).map((x) => x.id)).toEqual(['mock1', 'mock2'])
    expect(mockTestsFor(tests, 900).map((x) => x.id)).toEqual(['mockc1', 'mock1', 'mock2'])
  })
  it('도전 모의고사는 점수 눈금이 다르다', () => {
    expect(bandFor(18, 20, true).label).toBe('800~900점대')
    expect(bandFor(18, 20).label).toBe('500~600점대')
    expect(bandFor(5, 20, true).label).toBe('600점 아래')
    expect(bandSteps(true).goal).toBe(800)
    expect(bandSteps().goal).toBe(600)
  })
})
