// 달콩이가 지금 입고 있는 모습과 고른 코치 캐릭터를 화면 어디서든 알 수 있게 하는 연결선 (React context)
import { createContext, useContext } from 'react'
import { CHARACTERS, coachSay, type Character } from '../game/character'
import type { Look } from '../game/shop'

export const DalkongLookContext = createContext<Look>({})

export function useDalkongLook(): Look {
  return useContext(DalkongLookContext)
}

export const CoachCharacterContext = createContext<Character>('otter')

/** 지금 코치: id(otter/dog), 이름, 이모지, 그리고 말 바꾸기(say) */
export function useCoach() {
  const id = useContext(CoachCharacterContext)
  return { id, ...CHARACTERS[id], say: (text: string) => coachSay(text, id) }
}
