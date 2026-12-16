// 코치 캐릭터 고르기: 달콩이(수달, 기본) 또는 쮸리(강아지).
// 쮸리를 고르면 그림이 바뀌고, 코치가 하는 말 속의 "달콩이"도 "쮸리"로 바뀐다.
// (두 이름 모두 받침이 없어서 "~가/~는/~를/~랑"을 그대로 쓸 수 있다)
import type { SaveData } from '../storage/save.ts'

export type Character = 'otter' | 'dog'

// coin: 공부해서 모으는 것의 이름 (달콩이는 조개, 쮸리는 뼈다귀). 숫자는 같고 이름과 그림만 다르다.
// (조개·뼈다귀 둘 다 받침이 없어서 "~를/~가"를 그대로 쓸 수 있다)
export const CHARACTERS: Record<Character, { name: string; emoji: string; desc: string; coin: string; coinEmoji: string }> = {
  otter: { name: '달콩이', emoji: '🦦', desc: '조개를 꼭 쥔 아기 수달', coin: '조개', coinEmoji: '🐚' },
  dog: { name: '쮸리', emoji: '🐶', desc: '뼈다귀를 좋아하는 스탠다드 푸들', coin: '뼈다귀', coinEmoji: '🦴' },
}

export const CHARACTER_IDS = Object.keys(CHARACTERS) as Character[]

/** 지금 고른 코치 (고르지 않았으면 달콩이) */
export function characterOf(save: SaveData): Character {
  return save.settings.character === 'dog' ? 'dog' : 'otter'
}

/** 코치가 하는 말 속의 이름·이모지·조개를 고른 캐릭터에 맞게 바꾼다 */
export function coachSay(text: string, character: Character): string {
  if (character === 'otter') return text
  const c = CHARACTERS[character]
  return text.replaceAll('달콩이', c.name).replaceAll('🦦', c.emoji).replaceAll('조개', c.coin).replaceAll('🐚', c.coinEmoji)
}
