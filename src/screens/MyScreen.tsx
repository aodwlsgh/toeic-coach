import Dalkong from '../components/Dalkong'
import UpdatePanel from '../components/UpdatePanel'
import { levelInfo } from '../game/level'
import { studyDays } from '../game/stats'
import type { SaveData } from '../storage/save'

type Props = { save: SaveData; installed: boolean; onToggleSound: () => void }

/** 마이: 내 기록 + 설정 + 앱 정보 */
export default function MyScreen({ save, installed, onToggleSound }: Props) {
  const lv = levelInfo(save.xp)
  const firstTries = save.history.filter((r) => !r.retry)
  const rate = firstTries.length ? Math.round((firstTries.filter((r) => r.ok).length / firstTries.length) * 100) : 0
  const stats = [
    { icon: '🔥', label: '연속 학습', value: `${save.streak.count}일`, sub: `최고 ${save.streak.best}일` },
    { icon: '🧊', label: '보호권', value: `${save.streak.freezes}개`, sub: '7일 연속마다 +1' },
    { icon: '📅', label: '공부한 날', value: `${studyDays(save.history).size}일`, sub: '전체' },
    { icon: '✏️', label: '푼 문제', value: `${save.history.length}개`, sub: '다시 푼 것 포함' },
    { icon: '🎯', label: '한 번에 맞힘', value: `${rate}%`, sub: '처음 풀었을 때' },
    { icon: '⭐', label: '완료한 레슨', value: `${Object.keys(save.lessons).length}개`, sub: '' },
  ]
  return (
    <>
      <section className="profile-card">
        <Dalkong size={84} mood="happy" />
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

      <section className="stat-grid" aria-label="내 기록">
        {stats.map((s) => (
          <div key={s.label} className="stat-box">
            <span className="stat-box-label">
              {s.icon} {s.label}
            </span>
            <b>{s.value}</b>
            {s.sub && <span className="stat-box-sub">{s.sub}</span>}
          </div>
        ))}
      </section>

      <section className="setting-card">
        <h2>설정</h2>
        <button className="setting-row" role="switch" aria-checked={save.settings.sound} onClick={onToggleSound}>
          <span>🔊 효과음</span>
          <span className={save.settings.sound ? 'switch is-on' : 'switch'} aria-hidden="true">
            <span />
          </span>
        </button>
        <p className="small-note">백업(기록 옮기기) 기능은 나중 단계에서 여기에 생겨요.</p>
      </section>

      <section className="setting-card">
        <h2>앱 정보</h2>
        {!installed && <p className="small-note">📌 기록은 홈 화면 아이콘으로 열었을 때만 이어져요</p>}
        <UpdatePanel />
      </section>
    </>
  )
}
