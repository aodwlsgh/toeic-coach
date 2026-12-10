// 영어 읽어 주기: 브라우저에 들어 있는 음성 합성(Web Speech API, speechSynthesis)을 쓴다.
// 인터넷이나 유료 서비스 없이 폰에 들어 있는 목소리로 읽는다.
//
// 아이폰 주의점
// - 처음 한 번은 "사용자가 화면을 누르는 순간"에 말을 시켜야 소리가 난다 → unlockSpeech()
// - 목소리 목록은 조금 늦게 준비된다 → voiceschanged 이벤트를 기다린다

export type VoiceInfo = { name: string; lang: string; localService: boolean; default?: boolean }

/** 가장 알맞은 영어 목소리 고르기: 미국 영어 > 영국 영어 > 그 밖의 영어. 같은 조건이면 폰에 들어 있는(오프라인) 목소리 우선 */
export function pickVoice<V extends VoiceInfo>(voices: readonly V[]): V | null {
  const score = (v: V) => {
    const lang = v.lang.replace('_', '-').toLowerCase()
    if (!lang.startsWith('en')) return -1
    let s = lang === 'en-us' ? 30 : lang === 'en-gb' ? 20 : 10
    if (v.localService) s += 5
    // 아이폰 기본 미국 목소리 (Samantha) 우선
    if (/samantha/i.test(v.name)) s += 3
    // 장난스러운 효과 목소리는 피한다
    if (/(bells|bubbles|boing|cellos|whisper|zarvox|trinoids|jester|organ|bad news|good news|wobble|superstar|albert|fred|junior|ralph)/i.test(v.name)) s -= 25
    return s
  }
  let best: V | null = null
  let bestScore = -1
  for (const v of voices) {
    const s = score(v)
    if (s > bestScore) {
      best = v
      bestScore = s
    }
  }
  return bestScore >= 0 ? best : null
}

/** 읽기 전에 글자 다듬기: 빈칸(___)은 "blank"라고 읽지 않도록 잠깐 쉬기 */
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

function refreshVoice() {
  const s = synth()
  if (!s) return
  chosen = pickVoice(s.getVoices())
  listeners.forEach((fn) => fn())
}

if (speechSupported()) {
  refreshVoice()
  synth()!.addEventListener?.('voiceschanged', refreshVoice)
}

/** 지금 고른 영어 목소리 (없으면 null) */
export function currentVoice(): SpeechSynthesisVoice | null {
  if (!chosen) refreshVoice()
  return chosen
}

/** 목소리 목록이 바뀌면 알려 주기 (설정 화면용) */
export function onVoicesChanged(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let prefs = { slow: false }
/** 설정(천천히 읽기)을 알려 주기 */
export function setSpeechPrefs(next: { slow: boolean }) {
  prefs = next
}

/** 영어로 읽기. 소리를 낼 수 없으면 false */
export function speak(text: string, opts: { slow?: boolean } = {}): boolean {
  const s = synth()
  if (!s || !speechSupported()) return false
  const clean = speakableText(text)
  if (!clean) return false
  s.cancel()
  const u = new SpeechSynthesisUtterance(clean)
  const voice = currentVoice()
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'en-US'
  u.rate = (opts.slow ?? prefs.slow) ? RATE.slow : RATE.normal
  u.pitch = 1
  s.speak(u)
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
