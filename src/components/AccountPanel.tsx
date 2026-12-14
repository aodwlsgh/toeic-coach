import { useState } from 'react'
import { levelInfo } from '../game/level'
import { summarize } from '../sync/merge'
import { SyncError } from '../sync/client'
import type { SyncApi } from '../sync/useSync'
import type { SaveData } from '../storage/save'

function syncedText(at: string | null): string {
  if (!at) return '아직 맞춘 적 없어요'
  const mins = Math.floor((Date.now() - new Date(at).getTime()) / 60000)
  if (mins < 1) return '방금 맞췄어요'
  if (mins < 60) return `${mins}분 전에 맞췄어요`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}시간 전에 맞췄어요`
  return `${Math.floor(hours / 24)}일 전에 맞췄어요`
}

/** 마이 탭: 아이디로 로그인해서 여러 기기에서 같은 기록 쓰기 */
export default function AccountPanel({ sync }: { sync: SyncApi }) {
  if (!sync.configured) return null
  return (
    <section className="setting-card account-card" aria-labelledby="account-title">
      <h2 id="account-title">기기 연결</h2>
      {sync.loginId ? <LoggedIn sync={sync} /> : <LoginForm sync={sync} />}
    </section>
  )
}

export function LoginForm({ sync, initialMode = 'login', onDone }: { sync: SyncApi; initialMode?: 'login' | 'signup'; onDone?: () => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(sync.message)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (mode === 'signup' && password !== password2) {
      setError('비밀번호 두 칸이 서로 달라요.')
      return
    }
    setBusy(true)
    try {
      await sync.login(mode, id, password)
      onDone?.()
    } catch (err) {
      setError(err instanceof SyncError ? err.message : '로그인하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <p className="small-note">
        {mode === 'login'
          ? '로그인하면 폰을 바꿔도, 다른 기기에서도 같은 기록으로 공부해요. 로그인하지 않아도 지금처럼 쓸 수 있어요.'
          : '아이디는 영어 소문자·숫자·_ 로 4~20자, 비밀번호는 8자 이상이에요. 메일 주소는 필요 없어요.'}
      </p>
      <label className="field">
        <span>아이디</span>
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          required
        />
      </label>
      <label className="field">
        <span>비밀번호</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          required
        />
      </label>
      {mode === 'signup' && (
        <>
          <label className="field">
            <span>비밀번호 한 번 더</span>
            <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" required />
          </label>
          <p className="account-warn">비밀번호를 잊으면 메일로 찾을 수 없어요. 메모 앱에 꼭 적어 두세요.</p>
        </>
      )}
      {error && (
        <p className="backup-error" role="alert">
          {error}
        </p>
      )}
      <button className="big-button" type="submit" disabled={busy}>
        {busy ? '잠깐만요…' : mode === 'login' ? '로그인' : '가입하고 연결하기'}
      </button>
      <button
        type="button"
        className="text-button"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError(null)
        }}
      >
        {mode === 'login' ? '처음이에요. 아이디 만들기' : '이미 아이디가 있어요. 로그인하기'}
      </button>
    </form>
  )
}

function LoggedIn({ sync }: { sync: SyncApi }) {
  const statusText =
    sync.status === 'syncing'
      ? '맞추는 중이에요…'
      : sync.status === 'offline'
        ? '인터넷이 연결되면 맞출게요'
        : syncedText(sync.lastSyncedAt)
  return (
    <div className="account-in">
      <p className="account-id">
        <b>{sync.loginId}</b> 아이디로 연결됐어요
      </p>
      <p className={`small-note account-status is-${sync.status}`} role="status">
        {statusText}
      </p>
      {sync.message && (
        <p className="backup-error" role="alert">
          {sync.message}
        </p>
      )}
      <div className="backup-buttons">
        <button className="big-button soft" onClick={() => void sync.syncNow()} disabled={sync.status === 'syncing'}>
          지금 맞추기
        </button>
        <button
          className="big-button soft"
          onClick={() => {
            if (window.confirm('로그아웃할까요? 이 폰 기록은 그대로 남고, 다시 로그인하면 이어서 공부할 수 있어요.')) void sync.logout()
          }}
        >
          로그아웃
        </button>
      </div>
    </div>
  )
}

function SummaryCol({ title, data }: { title: string; data: SaveData }) {
  const s = summarize(data)
  return (
    <div className="choice-col">
      <h3>{title}</h3>
      <p>
        Lv.{levelInfo(s.xp).level} · {s.xp.toLocaleString()} XP
      </p>
      <p>연속 {s.streak}일</p>
      <p>푼 문제 {s.answered.toLocaleString()}개</p>
      <p>끝낸 레슨 {s.lessons}개</p>
    </div>
  )
}

export function ChoiceBox({ sync }: { sync: SyncApi }) {
  const c = sync.choice
  if (!c) return null
  return (
    <div className="account-choice" role="group" aria-label="어느 기록을 쓸지 고르기">
      <p>이 폰과 계정에 서로 다른 기록이 있어요. 어느 쪽으로 공부를 이어 갈까요?</p>
      <div className="choice-grid">
        <SummaryCol title="이 폰 기록" data={c.local} />
        <SummaryCol title="계정 기록" data={c.remote.data} />
      </div>
      <button className="big-button soft" onClick={() => void sync.choose('remote')} disabled={sync.status === 'syncing'}>
        계정 기록 받기
      </button>
      <p className="small-note">이 폰 기록은 "바꾸기 전 기록으로 되돌리기"로 다시 살릴 수 있어요.</p>
      <button className="big-button soft" onClick={() => void sync.choose('local')} disabled={sync.status === 'syncing'}>
        이 폰 기록 쓰기
      </button>
      <p className="small-note">계정에 있던 기록은 이 폰 기록으로 바뀌어요.</p>
      <button className="text-button" onClick={() => void sync.logout()}>
        고르지 않고 로그아웃
      </button>
    </div>
  )
}
