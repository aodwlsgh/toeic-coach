// 친구 랭킹: 지금까지 모은 경험치 전체로 순위를 매긴다. 월요일에도 0으로 돌아가지 않는다.
// (예전에는 주간 랭킹이었는데, 2026-12-16 친구 요청으로 누적으로 바꿈)
// 순위표는 창고(Supabase)가 각자 올린 기록의 전체 경험치(xp)로 만든다 (supabase/sql/league-total.sql).
import type { SaveData } from '../storage/save.ts'

/** 랭킹에 참여하는지 (B: 기본은 참여, 마이 탭에서 끌 수 있음) */
export function inLeague(save: SaveData): boolean {
  return save.settings.leagueOff !== true
}

export type LeagueRow = { loginId: string; xp: number; me: boolean }

/** 창고 순위표 + 이 폰에서 방금 얻은 경험치를 합쳐서 다시 줄 세우기 */
export function withMyXp(rows: LeagueRow[], loginId: string, myXp: number): LeagueRow[] {
  const others = rows.filter((r) => !r.me && r.loginId !== loginId)
  const mine = rows.find((r) => r.me || r.loginId === loginId)
  const me: LeagueRow = { loginId, xp: Math.max(myXp, mine?.xp ?? 0), me: true }
  return [...others, me].sort((a, b) => b.xp - a.xp || (a.me ? -1 : b.me ? 1 : a.loginId.localeCompare(b.loginId)))
}
