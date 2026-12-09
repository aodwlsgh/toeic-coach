import { levelInfo } from '../game/level'

type Props = {
  streak: number
  freezes: number
  hearts: number
  xp: number
  sound: boolean
  onToggleSound: () => void
}

/** 홈 화면 맨 위: 연속일 · 하트 · 레벨 · 소리 */
export default function StatusBar({ streak, freezes, hearts, xp, sound, onToggleSound }: Props) {
  const lv = levelInfo(xp)
  return (
    <header className="status-bar">
      <div className="stat" aria-label={`연속 ${streak}일, 보호권 ${freezes}개`}>
        <span className={streak > 0 ? 'stat-icon' : 'stat-icon dim'}>🔥</span>
        <strong>{streak}</strong>
        {freezes > 0 && <span className="stat-sub">🧊{freezes}</span>}
      </div>
      <div className="stat" aria-label={`하트 ${hearts}개`}>
        <span className="stat-icon">❤️</span>
        <strong>{hearts}</strong>
      </div>
      <div className="stat stat-level" aria-label={`레벨 ${lv.level}, 다음 레벨까지 ${lv.needed - lv.current} XP`}>
        <strong>Lv.{lv.level}</strong>
        <div className="xp-bar">
          <div className="xp-fill" style={{ width: `${(lv.current / lv.needed) * 100}%` }} />
        </div>
      </div>
      <button className="sound-toggle" onClick={onToggleSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'}>
        {sound ? '🔊' : '🔇'}
      </button>
    </header>
  )
}
