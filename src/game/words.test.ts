import { describe, expect, it } from 'vitest'
import { checkDict, displayWord, lookupWord, makeWordQuestion, missingWords, splitWords, type WordDict } from '../content/words.ts'
import { createEmptySave } from '../storage/save.ts'
import { addWord, buildWordQuiz, dueWordCount, hasWord, questionHistory, removeWord, wordCards } from './words.ts'
import { difficultyFor } from './quest.ts'

const dict: WordDict = {
  apple: { ko: '사과', pos: 'noun' },
  apples: { of: 'apple', note: 'apple이 여러 개' },
  cat: { ko: '고양이', pos: 'noun' },
  dog: { ko: '개', pos: 'noun' },
  pig: { ko: '돼지', pos: 'noun' },
  eat: { ko: '먹다', pos: 'verb' },
  big: { ko: '큰', pos: 'adj' },
  i: { ko: '나', pos: 'pron' },
}
const NOW = new Date('2026-12-10T12:00:00+09:00')
const at = (day: string) => new Date(`${day}T12:00:00+09:00`).toISOString()

describe('사전 찾기', () => {
  it('바뀐 모양은 기본형과 설명을 알려 준다', () => {
    expect(lookupWord(dict, 'Apples')).toEqual({ surface: 'apples', head: 'apple', entry: dict.apple, note: 'apple이 여러 개' })
    expect(lookupWord(dict, 'cat')?.head).toBe('cat')
    expect(lookupWord(dict, 'zebra')).toBeNull()
  })

  it('문장을 단어와 문장 부호로 나눈다', () => {
    expect(splitWords('I eat apples.')).toEqual([
      { text: 'I', word: true },
      { text: ' ', word: false },
      { text: 'eat', word: true },
      { text: ' ', word: false },
      { text: 'apples', word: true },
      { text: '.', word: false },
    ])
  })

  it('i는 I로 보여 준다', () => {
    expect(displayWord('i')).toBe('I')
  })

  it('사전에 없는 단어를 찾아낸다', () => {
    expect(missingWords(dict, ['I eat apples.', 'A big zebra!'])).toEqual(['a', 'zebra'])
  })

  it('사전 검사: 뜻이 겹치거나 기본형이 없으면 알려 준다', () => {
    expect(checkDict(dict)).toEqual([])
    const bad: WordDict = { ...dict, kitty: { ko: '고양이', pos: 'noun' }, dogs: { of: 'doggo', note: '여러 마리' } }
    expect(checkDict(bad)).toHaveLength(2)
  })
})

describe('뜻 맞히기 문제', () => {
  it('정답 뜻 1개 + 다른 뜻 3개, 보기가 겹치지 않는다', () => {
    const q = makeWordQuestion(dict, 'apple')!
    expect(q.id).toBe('word:apple')
    expect(q.question).toBe('apple')
    expect(q.choices).toHaveLength(4)
    expect(new Set(q.choices).size).toBe(4)
    expect(q.choices[q.answer]).toBe('사과')
  })

  it('같은 품사(명사)를 먼저 보기로 쓴다', () => {
    const q = makeWordQuestion(dict, 'apple')!
    const wrong = q.choices.filter((_, i) => i !== q.answer)
    expect(wrong.sort()).toEqual(['개', '고양이', '돼지'])
  })

  it('같은 단어는 언제나 같은 문제 (이어 풀기 때 바뀌지 않게)', () => {
    expect(makeWordQuestion(dict, 'cat')).toEqual(makeWordQuestion(dict, 'cat'))
  })

  it('바뀐 모양이나 사전에 없는 단어로는 문제를 만들지 않는다', () => {
    expect(makeWordQuestion(dict, 'apples')).toBeNull()
    expect(makeWordQuestion(dict, 'zebra')).toBeNull()
  })

  it('i 문제는 화면에 I로 나온다', () => {
    expect(makeWordQuestion(dict, 'i')!.question).toBe('I')
  })
})

describe('단어장', () => {
  it('담기 / 빼기 / 두 번 담아도 하나', () => {
    let s = createEmptySave(NOW)
    s = addWord(s, 'cat', NOW)
    s = addWord(s, 'cat', NOW)
    expect(Object.keys(s.words!)).toEqual(['cat'])
    expect(hasWord(s, 'cat')).toBe(true)
    s = removeWord(s, 'cat')
    expect(hasWord(s, 'cat')).toBe(false)
  })

  it('퀴즈 순서: 처음 보는 단어·복습 날 된 단어 → 못 외운 단어 → 외운 단어', () => {
    let s = createEmptySave(NOW)
    for (const w of ['cat', 'dog', 'pig', 'eat']) s = addWord(s, w, NOW)
    s.history = [
      { q: 'word:cat', ok: true, at: at('2026-12-09'), retry: false }, // 1번 칸, 12일에 복습 (아직)
      { q: 'word:dog', ok: false, at: at('2026-12-09'), retry: false }, // 0번 칸, 오늘 복습
    ]
    const ids = buildWordQuiz(dict, s, '2026-12-10').map((q) => q.id)
    expect(ids.slice(0, 3).sort()).toEqual(['word:dog', 'word:eat', 'word:pig'])
    expect(ids[3]).toBe('word:cat')
    expect(dueWordCount(s, '2026-12-10')).toBe(3)
  })

  it('단어 퀴즈 기록은 일반 문제 통계(난이도·복습 카드)에 섞이지 않는다', () => {
    const history = [
      ...Array.from({ length: 10 }, (_, i) => ({ q: `q${i}`, ok: true, at: at('2026-12-09'), retry: false })),
      ...Array.from({ length: 10 }, () => ({ q: 'word:cat', ok: false, at: at('2026-12-10'), retry: false })),
    ]
    expect(difficultyFor(history).rate).toBe(1)
    expect(questionHistory(history)).toHaveLength(10)
    expect([...wordCards(history).keys()]).toEqual(['cat'])
  })
})
