import { describe, expect, it } from 'vitest'
import { createClient, type Session } from './client.ts'
import { createFakeServer } from './fake-server.ts'

// 로그인 열쇠(세션)가 낡았을 때 새로 받는 과정 점검
function setup() {
  const server = createFakeServer()
  let clock = Date.UTC(2026, 11, 16, 3)
  const saved: Session[] = []
  const client = createClient({
    url: 'https://fake.supabase.co',
    key: 'pk',
    emailDomain: 'users.test',
    fetch: server.fetch,
    now: () => clock,
    onSession: (s) => saved.push(s),
  })
  const later = (hours: number) => (clock += hours * 3600_000)
  return { server, client, saved, later }
}

describe('로그인 열쇠 새로 받기', () => {
  it('열쇠가 아직 쓸 만하면 새로 받지 않는다', async () => {
    const { server, client, saved } = setup()
    const s = await client.signUp('dalkong', 'pass1234')
    expect(await client.fresh(s)).toEqual(s)
    expect(server.stats.refreshCalls).toBe(0)
    expect(saved).toHaveLength(0)
  })

  it('새 열쇠를 받으면 곧바로 알려 준다 (그래야 바로 저장할 수 있다)', async () => {
    const { client, saved, later } = setup()
    const s = await client.signUp('dalkong', 'pass1234')
    later(2)
    const next = await client.fresh(s)
    expect(next.refreshToken).not.toBe(s.refreshToken)
    expect(saved).toEqual([next])
  })

  it('동시에 여러 번 물어도 새로 받는 건 한 번뿐이다', async () => {
    const { server, client, later } = setup()
    const s = await client.signUp('dalkong', 'pass1234')
    later(2)
    const [a, b, c] = await Promise.all([client.fresh(s), client.fresh(s), client.fresh(s)])
    expect(server.stats.refreshCalls).toBe(1)
    expect(b).toEqual(a)
    expect(c).toEqual(a)
  })

  it('옛 열쇠로 다시 물어도 이미 받은 새 열쇠를 준다 (버려진 열쇠로 쫓겨나지 않는다)', async () => {
    const { server, client, later } = setup()
    const s = await client.signUp('dalkong', 'pass1234')
    later(2)
    const first = await client.fresh(s)
    const again = await client.fresh(s)
    expect(again).toEqual(first)
    expect(server.stats.refreshCalls).toBe(1)
    later(2)
    const third = await client.fresh(s)
    expect(third.refreshToken).not.toBe(first.refreshToken)
    expect(server.stats.refreshCalls).toBe(2)
  })
})
