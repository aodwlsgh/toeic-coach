// 앱과 동기화를 잇는 연결 고리 (React 훅).
// - 앱을 열 때, 다른 앱에 갔다 올 때, 기록이 바뀌고 3초 뒤에 창고와 맞춘다
// - 맞추는 동안 기록이 또 바뀌면 그 변화도 잃지 않게 한 번 더 합친다
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SaveData } from '../storage/save.ts'
import { createClient, SyncError, type RemoteSave } from './client.ts'
import { ID_EMAIL_DOMAIN, SUPABASE_KEY, SUPABASE_URL, syncConfigured } from './config.ts'
import { mergeSaves } from './merge.ts'
import { disableReminder } from './push.ts'
import { loadSyncState, resolveChoice, syncNow, writeSyncState, type SyncOutcome, type SyncState } from './sync.ts'

export type SyncStatus = 'off' | 'syncing' | 'ok' | 'offline' | 'error'
export type PendingChoice = { local: SaveData; remote: RemoteSave; state: SyncState }

type Options = {
  saveRef: { current: SaveData }
  save: SaveData
  /** 창고에서 받은 기록을 앱에 넣는다 (날짜 처리 포함) */
  apply: (next: SaveData) => void
  /** 이 폰 기록을 통째로 바꿀 때 (되돌리기용으로 보관) */
  replace: (next: SaveData) => void
}

const DEBOUNCE_MS = 3000

export function useSync({ saveRef, save, apply, replace }: Options) {
  const configured = syncConfigured()
  const client = useMemo(
    () => (configured ? createClient({ url: SUPABASE_URL, key: SUPABASE_KEY, emailDomain: ID_EMAIL_DOMAIN }) : null),
    [configured],
  )
  const [state, setState] = useState<SyncState | null>(() => (configured ? loadSyncState(window.localStorage) : null))
  const stateRef = useRef(state)
  const [status, setStatus] = useState<SyncStatus>(state ? 'ok' : 'off')
  const [message, setMessage] = useState<string | null>(null)
  const [choice, setChoice] = useState<PendingChoice | null>(null)
  const running = useRef(false)
  const again = useRef(false)
  // 맞추는 중에 또 부탁이 오면, 끝난 뒤 최신 run을 한 번 더 부른다
  const runRef = useRef<() => Promise<void>>(async () => {})

  const keep = useCallback((next: SyncState | null) => {
    stateRef.current = next
    setState(next)
    writeSyncState(window.localStorage, next)
  }, [])

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof SyncError && e.code === 'network') {
        setStatus('offline')
        setMessage(null)
        return
      }
      if (e instanceof SyncError && e.code === 'auth') keep(null)
      setStatus(e instanceof SyncError && e.code === 'auth' ? 'off' : 'error')
      setMessage(e instanceof SyncError ? e.message : '창고와 맞추지 못했어요. 잠시 뒤 다시 해 주세요.')
    },
    [keep],
  )

  const finish = useCallback(
    (out: SyncOutcome, sent: SaveData) => {
      if (out.kind === 'choice') {
        setChoice({ local: out.local, remote: out.remote, state: out.state })
        keep(out.state)
        setStatus('ok')
        return
      }
      keep(out.state)
      setStatus('ok')
      setMessage(null)
      if (!out.changed || out.save === sent) return
      // 맞추는 사이에 이 폰 기록이 또 바뀌었으면, 그 변화도 함께 담는다
      const current = saveRef.current
      apply(current === sent ? out.save : mergeSaves(sent, current, out.save))
    },
    [apply, keep, saveRef],
  )

  const run = useCallback(async () => {
    const st = stateRef.current
    if (!client || !st || choice) return
    if (running.current) {
      again.current = true
      return
    }
    running.current = true
    setStatus('syncing')
    const sent = saveRef.current
    try {
      finish(await syncNow(client, st, sent, new Date()), sent)
    } catch (e) {
      fail(e)
    } finally {
      running.current = false
      if (again.current) {
        again.current = false
        void runRef.current()
      }
    }
  }, [choice, client, fail, finish, saveRef])

  useEffect(() => {
    runRef.current = run
  }, [run])

  // 앱을 열 때 + 다른 앱에서 돌아올 때
  useEffect(() => {
    void run()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void run()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
    // 처음 한 번만 연결한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 기록이 바뀌면 조금 기다렸다가 올린다
  useEffect(() => {
    if (!stateRef.current) return
    const t = window.setTimeout(() => void run(), DEBOUNCE_MS)
    return () => window.clearTimeout(t)
  }, [save, run])

  const login = useCallback(
    async (mode: 'signup' | 'login', id: string, password: string) => {
      if (!client) return
      setMessage(null)
      try {
        const session = mode === 'signup' ? await client.signUp(id, password) : await client.signIn(id, password)
        keep({ session, rev: null, base: null, lastSyncedAt: null })
        await run()
      } catch (e) {
        if (e instanceof SyncError) throw e
        throw new SyncError('server', '로그인하지 못했어요. 잠시 뒤 다시 해 주세요.')
      }
    },
    [client, keep, run],
  )

  const logout = useCallback(async () => {
    const st = stateRef.current
    // 로그아웃하면 이 폰의 공부 알림도 끈다 (다른 사람이 이 폰을 쓸 수 있으니까)
    await disableReminder(client, st?.session ?? null, window.localStorage).catch(() => undefined)
    if (client && st) await client.signOut(st.session)
    keep(null)
    setChoice(null)
    setStatus('off')
    setMessage(null)
  }, [client, keep])

  const choose = useCallback(
    async (pick: 'local' | 'remote') => {
      if (!client || !choice) return
      setStatus('syncing')
      try {
        const out = await resolveChoice(client, choice.state, pick, saveRef.current, choice.remote, new Date())
        setChoice(null)
        if (out.kind === 'synced') {
          keep(out.state)
          if (pick === 'remote') replace(out.save)
        }
        setStatus('ok')
        setMessage(null)
      } catch (e) {
        fail(e)
      }
    },
    [choice, client, fail, keep, replace, saveRef],
  )

  /** 알림 등에 쓸 로그인 표 (곧 끝나면 새로 받아 저장) */
  const freshSession = useCallback(async () => {
    const st = stateRef.current
    if (!client || !st) return null
    const session = await client.fresh(st.session)
    if (session !== st.session) keep({ ...st, session })
    return session
  }, [client, keep])

  return {
    configured,
    client,
    freshSession,
    loginId: state?.session.loginId ?? null,
    lastSyncedAt: state?.lastSyncedAt ?? null,
    status,
    message,
    choice,
    login,
    logout,
    choose,
    syncNow: run,
  }
}

export type SyncApi = ReturnType<typeof useSync>
