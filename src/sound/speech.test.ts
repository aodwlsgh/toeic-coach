import { describe, expect, it } from 'vitest'
import { englishVoiceList, pickVoice, speakableText, speakerVoices, voiceGender } from './speech.ts'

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

describe('고품질 목소리 / 직접 고른 목소리', () => {
  const list = [
    { name: 'Samantha', lang: 'en-US', localService: true, voiceURI: 'com.apple.voice.compact.en-US.Samantha' },
    { name: 'Ava', lang: 'en-US', localService: true, voiceURI: 'com.apple.voice.premium.en-US.Ava' },
    { name: 'Daniel', lang: 'en-GB', localService: true, voiceURI: 'com.apple.voice.enhanced.en-GB.Daniel' },
    { name: 'Bubbles', lang: 'en-US', localService: true },
    { name: 'Yuna', lang: 'ko-KR', localService: true },
  ]
  it('프리미엄(고품질) 목소리를 먼저', () => expect(pickVoice(list)?.name).toBe('Ava'))
  it('직접 고른 목소리가 있으면 그것', () =>
    expect(pickVoice(list, 'com.apple.voice.compact.en-US.Samantha')?.name).toBe('Samantha'))
  it('고른 목소리가 사라졌으면 자동으로', () => expect(pickVoice(list, 'gone')?.name).toBe('Ava'))
  it('설정 목록: 영어만, 장난 목소리 빼고, 좋은 순서', () =>
    expect(englishVoiceList(list).map((v) => v.name)).toEqual(['Ava', 'Samantha', 'Daniel']))
})

describe('읽을 글자 다듬기', () => {
  it('빈칸은 쉬기로', () => expect(speakableText('I ___ a student.')).toBe('I , a student.'))
  it('빈칸 여러 개 띄어쓰기 정리', () => expect(speakableText('  Hello   world ')).toBe('Hello world'))
})

describe('대화 듣기: 남자/여자 목소리 나누기', () => {
  const v = (name: string, lang = 'en-US') => ({ name, lang, localService: true, voiceURI: name })
  it('이름으로 성별을 짐작한다', () => {
    expect(voiceGender(v('Samantha'))).toBe('W')
    expect(voiceGender(v('Daniel', 'en-GB'))).toBe('M')
    expect(voiceGender(v('Google UK English Male', 'en-GB'))).toBe('M')
    expect(voiceGender(v('Unknown voice'))).toBeNull()
  })
  it('고른 목소리가 여자면 여자 역, 남자 역은 다른 남자 목소리', () => {
    const voices = [v('Samantha'), v('Daniel', 'en-GB'), v('Fred')]
    const r = speakerVoices(voices, voices[0])
    expect(r.W.voice?.name).toBe('Samantha')
    expect(r.M.voice?.name).toBe('Daniel')
  })
  it('고른 목소리가 남자면 남자 역', () => {
    const voices = [v('Samantha'), v('Daniel', 'en-GB')]
    const r = speakerVoices(voices, voices[1])
    expect(r.M.voice?.name).toBe('Daniel')
    expect(r.W.voice?.name).toBe('Samantha')
  })
  it('다른 성별 목소리가 없으면 같은 목소리로 높낮이만 바꾼다', () => {
    const voices = [v('Samantha')]
    const r = speakerVoices(voices, voices[0])
    expect(r.M.voice?.name).toBe('Samantha')
    expect(r.M.pitch).toBeLessThan(1)
    expect(r.W.pitch).toBe(1)
  })
})
