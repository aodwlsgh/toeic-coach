import { describe, expect, it } from 'vitest'
import type { BlankQuestion, ChoiceQuestion, OrderQuestion } from '../content/types.ts'
import { correctAnswerText, isCorrect, shuffleWords } from './grade.ts'

const base = { level: 1 as const, prompt: 'p', hint: 'h', explanation: 'e' }
const choice: ChoiceQuestion = { ...base, id: 'c', type: 'choice', question: 'apple', choices: ['사과', '배'], answer: 0 }
const blank: BlankQuestion = {
  ...base, id: 'b', type: 'blank', sentence: 'I ___ a student.', translation: 't', choices: ['am', 'is', 'are'], answer: 0,
}
const order: OrderQuestion = { ...base, id: 'o', type: 'order', translation: 't', words: ['I', 'am', 'hungry'], ending: '.' }

describe('정답 판정', () => {
  it('보기 문제: 정답 번호만 맞음', () => {
    expect(isCorrect(choice, { kind: 'choice', index: 0 })).toBe(true)
    expect(isCorrect(choice, { kind: 'choice', index: 1 })).toBe(false)
    expect(isCorrect(blank, { kind: 'choice', index: 0 })).toBe(true)
    expect(isCorrect(blank, { kind: 'choice', index: 2 })).toBe(false)
  })
  it('순서 문제: 순서가 정확히 같아야 맞음', () => {
    expect(isCorrect(order, { kind: 'order', words: ['I', 'am', 'hungry'] })).toBe(true)
    expect(isCorrect(order, { kind: 'order', words: ['am', 'I', 'hungry'] })).toBe(false)
    expect(isCorrect(order, { kind: 'order', words: ['I', 'am'] })).toBe(false)
  })
  it('종류가 다른 답은 틀림', () => {
    expect(isCorrect(order, { kind: 'choice', index: 0 })).toBe(false)
    expect(isCorrect(choice, { kind: 'order', words: ['사과'] })).toBe(false)
  })
  it('정답 글자 만들기', () => {
    expect(correctAnswerText(choice)).toBe('사과')
    expect(correctAnswerText(blank)).toBe('I am a student.')
    expect(correctAnswerText(order)).toBe('I am hungry.')
  })
})

describe('단어 섞기', () => {
  it('섞은 결과가 정답 순서와 같지 않음 (주사위가 섞지 않는 값만 나와도)', () => {
    // 항상 0.999...가 나오면 피셔-예이츠 섞기가 아무것도 안 바꾼다
    const result = shuffleWords(['I', 'am', 'hungry'], () => 0.9999)
    expect(result).not.toEqual(['I', 'am', 'hungry'])
    expect([...result].sort()).toEqual(['I', 'am', 'hungry'].sort())
  })
  it('단어 수와 종류는 그대로', () => {
    let seed = 1
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 50; i++) {
      const r = shuffleWords(['a', 'b', 'c', 'd'], rand)
      expect([...r].sort()).toEqual(['a', 'b', 'c', 'd'])
      expect(r).not.toEqual(['a', 'b', 'c', 'd'])
    }
  })
})
