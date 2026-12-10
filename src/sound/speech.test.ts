import { describe, expect, it } from 'vitest'
import { pickVoice, speakableText } from './speech.ts'

const v = (name: string, lang: string, localService = true) => ({ name, lang, localService })

describe('영어 목소리 고르기', () => {
  it('미국 영어를 가장 먼저', () =>
    expect(pickVoice([v('Daniel', 'en-GB'), v('Yuna', 'ko-KR'), v('Samantha', 'en-US')])?.name).toBe('Samantha'))
  it('미국 영어가 없으면 영국 영어', () => expect(pickVoice([v('Yuna', 'ko-KR'), v('Daniel', 'en-GB')])?.name).toBe('Daniel'))
  it('영어 목소리가 없으면 null', () => expect(pickVoice([v('Yuna', 'ko-KR')])).toBeNull())
  it('장난 목소리는 피함', () => expect(pickVoice([v('Bubbles', 'en-US'), v('Karen', 'en-AU')])?.name).toBe('Karen'))
  it('밑줄 표기(en_US)도 알아봄', () => expect(pickVoice([v('X', 'en_US')])?.name).toBe('X'))
  it('폰에 들어 있는 목소리 우선', () =>
    expect(pickVoice([v('Online', 'en-US', false), v('Local', 'en-US', true)])?.name).toBe('Local'))
})

describe('읽을 글자 다듬기', () => {
  it('빈칸은 쉬기로', () => expect(speakableText('I ___ a student.')).toBe('I , a student.'))
  it('빈칸 여러 개 띄어쓰기 정리', () => expect(speakableText('  Hello   world ')).toBe('Hello world'))
})
