import MicTest from '../components/MicTest'
import { GOAL_IDS, GOALS, goalOf, type Goal } from '../game/goal'
import { useCoach } from '../components/dalkong-look'
import { CHARACTER_IDS, CHARACTERS, type Character } from '../game/character'
import Icon, { type IconName } from '../components/Icon'
import { useEffect, useState } from 'react'
import BackupPanel from '../components/BackupPanel'
import Dalkong from '../components/Dalkong'
import ResetPanel from '../components/ResetPanel'
import AccountPanel from '../components/AccountPanel'
import ReminderPanel from '../components/ReminderPanel'
import SecurityPanel from '../components/SecurityPanel'
import type { SyncApi } from '../sync/useSync'
import UpdatePanel from '../components/UpdatePanel'
import { levelInfo } from '../game/level'
import { shellBalance } from '../game/shop'
import { studyDays } from '../game/stats'
import { allVoices, currentVoice, englishVoiceList, onVoicesChanged, speak, speechSupported, voiceKey } from '../sound/speech'
import type { SaveData } from '../storage/save'

type SettingKey = 'sound' | 'autoSpeak' | 'slowSpeak'
type Props = {
  save: SaveData
  installed: boolean
  onToggle: (key: SettingKey) => void
  /** 영어 목소리 직접 고르기 (undefined = 자동) */
  onChooseVoice: (voice: string | undefined) => void
  /** 친구 랭킹 참여 켜기/끄기 */
  onToggleLeague: () => void
  /** 코치 캐릭터 고르기 (달콩이 / 쮸리) */
  onChooseCharacter: (c: Character) => void
  onChooseGoal: (g: Goal) => void
  onBackedUp: (next: SaveData) => void
  onRestore: (data: SaveData) => void
  canUndoRestore: boolean
  onUndoRestore: () => void
  onOpenShop: () => void
  sync: SyncApi
  onReset: () => void
}

/** 마이: 내 기록 + 설정 + 앱 정보 */
export default function MyScreen({ save, installed, onToggle, onChooseVoice, onToggleLeague, onChooseCharacter, onChooseGoal, onBackedUp, onRestore, canUndoRestore, onUndoRestore, onOpenShop, onReset, sync }: Props) {
  const goal = goalOf(save)
  const coach = useCoach()
  const lv = levelInfo(save.xp)
  const firstTries = save.history.filter((r) => !r.retry)
  const rate = firstTries.length ? Math.round((firstTries.filter((r) => r.ok).length / firstTries.length) * 100) : 0
  const stats = [
    { icon: 'flame' as IconName, label: '연속', value: `${save.streak.count}일`, sub: `최고 ${save.streak.best}일` },
    { icon: 'ice' as IconName, label: '보호권', value: `${save.streak.freezes}개`, sub: '7일마다 +1' },
    { icon: 'calendar' as IconName, label: '공부일', value: `${studyDays(save.history).size}일`, sub: '전체' },
    { icon: 'pencil' as IconName, label: '푼 문제', value: `${save.history.length}개`, sub: '전체' },
    { icon: 'target' as IconName, label: '정답률', value: `${rate}%`, sub: '처음 시도' },
    { icon: 'star' as IconName, label: '레슨', value: `${Object.keys(save.lessons).length}개`, sub: '완료' },
  ]
  return (
    <>
      <section className="profile-card">
        <Dalkong size={84} mood="happy" withBg />
        <div>
          <p className="profile-level">Lv.{lv.level}</p>
          <p className="small-note">
            모은 경험치 {save.xp} XP · 다음 레벨까지 {lv.needed - lv.current} XP
          </p>
          <div className="xp-bar big">
            <div className="xp-fill" style={{ width: `${(lv.current / lv.needed) * 100}%` }} />
          </div>
        </div>
      </section>

      <section className="setting-card goal-card" aria-label="목표 점수 고르기">
        <h2>내 목표</h2>
        <div className="goal-grid">
          {GOAL_IDS.map((g) => (
            <button key={g} type="button" className={`goal-option ${goal === g ? 'is-on' : ''}`} aria-pressed={goal === g} onClick={() => onChooseGoal(g)}>
              <b>{GOALS[g].label}</b>
              <small>{GOALS[g].desc}</small>
            </button>
          ))}
        </div>
        <p className="setting-help">800~900을 고르면 학습 지도에 6~7단계(고급 문법, 어휘, 긴 독해)가 생기고, 모의고사는 어려운 도전 회차부터 봐요. 언제든 바꿀 수 있어요.</p>
      </section>

      <section className="setting-card character-card" aria-label="코치 캐릭터 고르기">
        <h2>코치 캐릭터</h2>
        <div className="character-grid">
          {CHARACTER_IDS.map((id) => (
            <button key={id} type="button" className={`character-option ${coach.id === id ? 'is-on' : ''}`} aria-pressed={coach.id === id} onClick={() => onChooseCharacter(id)}>
              <Dalkong size={96} mood="happy" character={id} />
              <b>{CHARACTERS[id].name}</b>
              <small>{CHARACTERS[id].desc}</small>
            </button>
          ))}
        </div>
        <p className="setting-help">꾸미기 아이템은 두 캐릭터가 함께 써요.</p>
      </section>

      <button className="big-button shop-open" onClick={onOpenShop}>
        <Icon name="shell" /> {coach.coin} 상점, {coach.name} 꾸미기 <span className="shop-open-count">{shellBalance(save)}개</span>
      </button>

      <section className="stat-grid" aria-label="내 기록">
        {stats.map((s) => (
          <div key={s.label} className="stat-box">
            <span className="stat-box-label">
              <Icon name={s.icon} /> {s.label}
            </span>
            <b>{s.value}</b>
            {s.sub && <span className="stat-box-sub">{s.sub}</span>}
          </div>
        ))}
      </section>

      <section className="setting-card">
        <h2>설정</h2>
        <Switch label="효과음" on={save.settings.sound} onClick={() => onToggle('sound')} />
        <Switch label="정답 영어 자동으로 읽기" on={save.settings.autoSpeak ?? false} onClick={() => onToggle('autoSpeak')} />
        <Switch label="천천히 읽기" on={save.settings.slowSpeak ?? false} onClick={() => onToggle('slowSpeak')} />
        <VoiceCheck chosen={save.settings.voice} onChoose={onChooseVoice} />
        {sync.loginId && (
          <>
            <Switch label="친구 랭킹에 참여" on={save.settings.leagueOff !== true} onClick={onToggleLeague} />
            <p className="setting-help">홈의 친구 랭킹에 내 아이디와 지금까지 모은 경험치가 보여요. 끄면 랭킹에서 빠져요.</p>
          </>
        )}
      </section>

      <MicTest installed={installed} />

      <AccountPanel sync={sync} />

      <ReminderPanel key={sync.loginId ?? "none"} sync={sync} installed={installed} />

      <SecurityPanel key={sync.loginId ?? 'none'} sync={sync} />

      <BackupPanel save={save} onBackedUp={onBackedUp} onRestore={onRestore} canUndo={canUndoRestore} onUndo={onUndoRestore} />

      <section className="setting-card">
        <h2>앱 정보</h2>
        {!installed && <p className="small-note">기록은 홈 화면 아이콘으로 열었을 때만 이어져요</p>}
        <UpdatePanel />
      </section>

      <ResetPanel onReset={onReset} canUndo={canUndoRestore} onUndo={onUndoRestore} />
    </>
  )
}

function Switch({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button className="setting-row" role="switch" aria-checked={on} onClick={onClick}>
      <span>{label}</span>
      <span className={on ? 'switch is-on' : 'switch'} aria-hidden="true">
        <span />
      </span>
    </button>
  )
}

const SAMPLE = 'Hello! Nice to meet you. Let’s study English together.'

/** 영어 목소리 시험하기 + 직접 고르기 */
function VoiceCheck({ chosen, onChoose }: { chosen?: string; onChoose: (voice: string | undefined) => void }) {
  const [, setTick] = useState(0)
  useEffect(() => onVoicesChanged(() => setTick((t) => t + 1)), [])
  if (!speechSupported()) {
    return <p className="small-note voice-note">이 브라우저는 영어 읽어 주기를 지원하지 않아요.</p>
  }
  const voice = currentVoice()
  const list = englishVoiceList(allVoices())
  return (
    <div className="voice-check">
      <button className="big-button soft" onClick={() => speak(SAMPLE)}>
        <Icon name="speaker" /> 영어 목소리 들어 보기
      </button>
      <p className="small-note voice-note">
        {voice ? `지금 목소리: ${voice.name} (${voice.lang})` : '영어 목소리를 찾는 중이에요… 안 들리면 아래 안내를 봐 주세요.'}
      </p>
      <p className="small-note">소리가 안 나면 ① 폰 옆 무음 스위치 ② 볼륨 버튼을 확인해 주세요.</p>
      {list.length > 0 && (
        <details className="voice-picker">
          <summary>목소리 직접 고르기 (이 폰에서 찾은 영어 목소리 {list.length}개)</summary>
          <p className="small-note">누르면 그 목소리로 들려주고, 앞으로 그 목소리로 읽어요.</p>
          <ul>
            <li>
              <button className={`voice-option ${!chosen ? 'is-on' : ''}`} onClick={() => onChoose(undefined)}>
                <span>자동으로 고르기 (추천)</span>
                {!chosen && <Icon name="check" />}
              </button>
            </li>
            {list.map((v) => {
              const key = voiceKey(v)
              const on = chosen === key
              return (
                <li key={key}>
                  <button
                    className={`voice-option ${on ? 'is-on' : ''}`}
                    onClick={() => {
                      onChoose(key)
                      speak(SAMPLE, { voice: v })
                    }}
                  >
                    <span>
                      {v.name} <small>({v.lang})</small>
                    </span>
                    {on && <Icon name="check" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </details>
      )}
    </div>
  )
}
