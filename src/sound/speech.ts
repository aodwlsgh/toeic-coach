// 영어 읽어 주기: 브라우저에 들어 있는 음성 합성(Web Speech API, speechSynthesis)을 쓴다.
// 인터넷이나 유료 서비스 없이 폰에 들어 있는 목소리로 읽는다.
//
// 아이폰 주의점
// - 처음 한 번은 "사용자가 화면을 누르는 순간"에 말을 시켜야 소리가 난다 → unlockSpeech()
// - 목소리 목록은 조금 늦게 준비된다 → voiceschanged 이벤트를 기다린다

export type VoiceInfo = { name: string; lang: string; localService: boolean; default?: boolean; voiceURI?: string }

/** 장난스러운 효과 목소리 (공부용으로 쓰지 않음) */
const NOVELTY = /(bells|bubbles|boing|cellos|whisper|zarvox|trinoids|jester|organ|bad news|good news|wobble|superstar|albert|fred|junior|ralph|grandma|grandpa|rocko|shelley|sandy|eddy|flo|reed)/i

export function isNovelty(v: VoiceInfo): boolean {
  return NOVELTY.test(v.name)
}

export function isEnglish(v: VoiceInfo): boolean {
  return v.lang.replace('_', '-').toLowerCase().startsWith('en')
}

/** 목소리 점수: 높을수록 좋음 (영어가 아니면 -1) */
export function voiceScore(v: VoiceInfo): number {
  const lang = v.lang.replace('_', '-').toLowerCase()
  if (!lang.startsWith('en')) return -1
  let s = lang === 'en-us' ? 30 : lang === 'en-gb' ? 20 : 10
  if (v.localService) s += 5
  // 고품질(프리미엄/향상된) 목소리 우선
  const id = `${v.name} ${v.voiceURI ?? ''}`
  if (/premium|프리미엄/i.test(id)) s += 12
  else if (/enhanced|향상/i.test(id)) s += 9
  // 아이폰 미국 목소리 중 자연스러운 편
  if (/samantha|ava|allison|evan|zoe|nicky|tom|susan/i.test(v.name)) s += 3
  if (isNovelty(v)) s -= 25
  return s
}

/** 가장 알맞은 영어 목소리 고르기: 고품질 > 미국 영어 > 영국 영어 > 그 밖의 영어. 같은 조건이면 폰 안의 목소리 우선 */
export function pickVoice<V extends VoiceInfo>(voices: readonly V[], preferred?: string): V | null {
  if (preferred) {
    const chosen = voices.find((v) => (v.voiceURI ?? v.name) === preferred)
    if (chosen) return chosen
  }
  let best: V | null = null
  let bestScore = -1
  for (const v of voices) {
    const s = voiceScore(v)
    if (s > bestScore) {
      best = v
      bestScore = s
    }
  }
  return bestScore >= 0 ? best : null
}

/** 설정 화면에 보여 줄 영어 목소리 목록 (장난 목소리 빼고, 좋은 순서로) */
export function englishVoiceList<V extends VoiceInfo>(voices: readonly V[]): V[] {
  return voices.filter((v) => isEnglish(v) && !isNovelty(v)).sort((a, b) => voiceScore(b) - voiceScore(a))
}

/** 목소리를 저장할 때 쓰는 이름표 */
export function voiceKey(v: VoiceInfo): string {
  return v.voiceURI ?? v.name
}

/** 읽기 전에 글자 다듬기: 빈칸(___)은 "blank"라고 읽지 않도록 잠깐 쉬기 */
/** 이름으로 짐작한 목소리 성별 (모르면 null). 폰은 성별을 알려 주지 않아서 잘 알려진 이름으로 짐작한다 */
const MALE_NAMES = /\b(aaron|arthur|daniel|evan|gordon|lee|nathan|oliver|rishi|tom|alex|david|mark|guy|ryan|christopher|eric|andrew|brian|roger|steffan|james|george|thomas|male)\b/i
const FEMALE_NAMES = /\b(samantha|ava|allison|susan|zoe|nicky|karen|moira|tessa|fiona|kate|serena|martha|catherine|victoria|veena|zira|aria|jenny|hazel|emma|michelle|libby|sonia|female)\b/i
export function voiceGender(v: VoiceInfo): 'M' | 'W' | null {
  if (FEMALE_NAMES.test(v.name)) return 'W'
  if (MALE_NAMES.test(v.name)) return 'M'
  return null
}

export type SpeakerVoice<V> = { voice: V | null; pitch: number }

/**
 * 대화 듣기용 목소리 나누기: 고른 목소리는 그 성별 쪽을 맡고, 다른 성별은 가장 좋은 영어 목소리를 찾는다.
 * 못 찾으면 같은 목소리로 높낮이(pitch)만 바꿔 두 사람을 구분한다.
 */
export function speakerVoices<V extends VoiceInfo>(voices: readonly V[], main: V | null): { M: SpeakerVoice<V>; W: SpeakerVoice<V> } {
  const mainGender: 'M' | 'W' = (main && voiceGender(main)) ?? 'W'
  const other: 'M' | 'W' = mainGender === 'M' ? 'W' : 'M'
  const candidates = englishVoiceList(voices).filter((v) => voiceGender(v) === other && (!main || voiceKey(v) !== voiceKey(main)))
  const otherVoice = candidates[0] ?? null
  const mainPart: SpeakerVoice<V> = { voice: main, pitch: 1 }
  const otherPart: SpeakerVoice<V> = otherVoice ? { voice: otherVoice, pitch: 1 } : { voice: main, pitch: other === 'M' ? 0.75 : 1.3 }
  return mainGender === 'M' ? { M: mainPart, W: otherPart } : { M: otherPart, W: mainPart }
}

export function speakableText(text: string): string {
  return text.replace(/_{2,}/g, ', ').replace(/\s+/g, ' ').trim()
}

export const RATE = { normal: 0.9, slow: 0.6 } as const

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

export function speechSupported(): boolean {
  return synth() !== null && typeof SpeechSynthesisUtterance !== 'undefined'
}

let chosen: SpeechSynthesisVoice | null = null
const listeners = new Set<() => void>()
let prefs: { slow: boolean; voice?: string } = { slow: false }

function refreshVoice(notify = true) {
  const s = synth()
  if (!s) return
  chosen = pickVoice(s.getVoices(), prefs.voice)
  if (notify) listeners.forEach((fn) => fn())
}

/** 폰이 앱에 알려 준 목소리 전체 */
export function allVoices(): SpeechSynthesisVoice[] {
  return synth()?.getVoices() ?? []
}

if (speechSupported()) {
  refreshVoice()
  synth()!.addEventListener?.('voiceschanged', () => refreshVoice())
}

/** 지금 고른 영어 목소리 (없으면 null) */
export function currentVoice(): SpeechSynthesisVoice | null {
  // 화면을 그리는 도중에 불리므로, 다시 찾기만 하고 화면에 "바뀌었어요" 알림은 보내지 않는다
  // (알림을 보내면 화면이 또 그려지고 → 또 알림 → 끝없이 반복되어 앱이 멈춘다)
  if (!chosen) refreshVoice(false)
  return chosen
}

/** 목소리 목록이 바뀌면 알려 주기 (설정 화면용) */
export function onVoicesChanged(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** 설정(천천히 읽기, 직접 고른 목소리)을 알려 주기 */
export function setSpeechPrefs(next: { slow: boolean; voice?: string }) {
  const voiceChanged = next.voice !== prefs.voice
  prefs = next
  if (voiceChanged) refreshVoice()
}

/** 영어로 읽기. 소리를 낼 수 없으면 false. voice를 주면 그 목소리로 (미리 듣기용) */
export function speak(text: string, opts: { slow?: boolean; voice?: SpeechSynthesisVoice } = {}): boolean {
  const s = synth()
  if (!s || !speechSupported()) return false
  const clean = speakableText(text)
  if (!clean) return false
  s.cancel()
  const u = new SpeechSynthesisUtterance(clean)
  const voice = opts.voice ?? currentVoice()
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'en-US'
  u.rate = (opts.slow ?? prefs.slow) ? RATE.slow : RATE.normal
  u.pitch = 1
  s.speak(u)
  return true
}

/** 대화·안내 방송 읽기: 줄마다 이어서 읽고, 남자(M)/여자(W)는 다른 목소리로. 소리를 낼 수 없으면 false */
export function speakLines(lines: readonly { who?: 'M' | 'W'; en: string }[], opts: { slow?: boolean } = {}): boolean {
  const s = synth()
  if (!s || !speechSupported() || lines.length === 0) return false
  s.cancel()
  const main = currentVoice()
  const parts = speakerVoices(s.getVoices(), main)
  for (const line of lines) {
    const clean = speakableText(line.en)
    if (!clean) continue
    const part = line.who ? parts[line.who] : { voice: main, pitch: 1 }
    const u = new SpeechSynthesisUtterance(clean)
    if (part.voice) u.voice = part.voice
    u.lang = part.voice?.lang ?? 'en-US'
    u.rate = (opts.slow ?? prefs.slow) ? RATE.slow : RATE.normal
    u.pitch = part.pitch
    s.speak(u)
  }
  return true
}

export function stopSpeaking() {
  synth()?.cancel()
}

let unlocked = false
/** 아이폰용: 첫 터치 때 소리 없는 말을 한 번 시켜서 읽기 기능을 깨운다 */
export function unlockSpeech() {
  if (unlocked || !speechSupported()) return
  unlocked = true
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  synth()!.speak(u)
}
