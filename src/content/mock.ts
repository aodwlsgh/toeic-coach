// 미니 모의고사 (content/mock-tests.json): 토익 모양 26문제. 회차마다 듣기 14 (Part 1·2·3·4) + 읽기 12 (Part 5·6·7).
import type { Lesson, Question } from './types.ts'
import { passageBlankLine } from './passage.ts'

/** p1 사진 묘사(듣고 그림 고르기) / p2 질문-응답 / p3 대화 듣기 / p4 안내 방송 듣기 / p5 문법·어휘 빈칸 / p6 글 빈칸 채우기 / p7 독해 */
export type MockPart = 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'p6' | 'p7'
export type MockQuestion = Question & { part: MockPart }
/** hard: 토익 800~900 목표용 도전 모의고사 (점수 눈금이 다르다) */
export type MockTest = { id: string; title: string; hard?: boolean; questions: MockQuestion[] }
export type MockTests = { tests: MockTest[] }

export const LISTENING_PARTS: MockPart[] = ['p1', 'p2', 'p3', 'p4']

/** 회차마다 문제 수 (듣기 / 전체) */
export const MOCK_SIZE = { listening: 14, total: 26 }

export const PART_NAMES: Record<MockPart, string> = {
  p1: 'Part 1 사진 묘사',
  p2: 'Part 2 질문-응답',
  p3: 'Part 3 대화 듣기',
  p4: 'Part 4 안내 방송 듣기',
  p5: 'Part 5 문법·어휘',
  p6: 'Part 6 글 빈칸 채우기',
  p7: 'Part 7 독해',
}

/** 문제 id → 파트 */
export function mockParts(tests: MockTest[]): Record<string, MockPart> {
  return Object.fromEntries(tests.flatMap((t) => t.questions.map((q) => [q.id, q.part] as const)))
}

/** 검사기에 넣으려고 레슨 모양으로 바꾸기 */
export function mockAsLessons(tests: MockTest[]): Lesson[] {
  return tests.map((t) => ({ id: t.id, title: t.title, intro: '미니 모의고사', questions: t.questions }) as unknown as Lesson)
}

/** 모의고사 모양 검사: 회차마다 26문제, 파트 구성, 문제 id 겹침 */
export function checkMockTests(tests: MockTest[]): string[] {
  const problems: string[] = []
  const ids = new Set<string>()
  for (const t of tests) {
    if (t.questions.length !== MOCK_SIZE.total) problems.push(`${t.id}: 문제가 ${t.questions.length}개예요 (${MOCK_SIZE.total}개여야 해요)`)
    const count = (parts: MockPart[]) => t.questions.filter((q) => parts.includes(q.part)).length
    if (count(LISTENING_PARTS) !== MOCK_SIZE.listening) problems.push(`${t.id}: 듣기 문제가 ${MOCK_SIZE.listening}개가 아니에요`)
    // 토익 순서: Part 1 → 2 → 3 → 4 → 5 → 6 → 7
    const order = Object.keys(PART_NAMES)
    if (t.questions.some((q, i) => i > 0 && order.indexOf(q.part) < order.indexOf(t.questions[i - 1].part))) problems.push(`${t.id}: 파트 순서가 토익 순서(1→2→3→4→5→6→7)가 아니에요`)
    for (const q of t.questions) {
      if (ids.has(q.id)) problems.push(`${t.id}: 문제 id "${q.id}" 가 두 번 나와요`)
      ids.add(q.id)
      if (!(q.part in PART_NAMES)) problems.push(`${q.id}: 파트 "${q.part}" 를 알 수 없어요`)
      if ((q.part === 'p1' || q.part === 'p2') && q.type !== 'listen') problems.push(`${q.id}: 듣기 파트인데 듣기 문제가 아니에요`)
      if (q.part === 'p2' && !(q.type === 'listen' && q.respond)) problems.push(`${q.id}: Part 2는 질문-응답(respond) 문제여야 해요`)
      if ((q.part === 'p3' || q.part === 'p4') && !(q.type === 'choice' && q.talk)) problems.push(`${q.id}: Part 3·4는 듣기(talk) 문제여야 해요`)
      if (q.part === 'p3' && q.type === 'choice' && q.talk && !q.talk.lines.every((l) => l.who)) problems.push(`${q.id}: Part 3는 두 사람 대화여야 해요`)
      if (q.part === 'p6' && !(q.type === 'choice' && q.passage && passageBlankLine(q.passage) >= 0)) problems.push(`${q.id}: Part 6는 빈칸(___)이 있는 글 문제여야 해요`)
      if (q.part === 'p4' && q.type === 'choice' && q.talk && q.talk.lines.some((l) => l.who)) problems.push(`${q.id}: Part 4는 한 사람이 말하는 안내 방송이에요`)
    }
  }
  return problems
}
