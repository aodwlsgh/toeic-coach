import Confetti from '../components/Confetti'
import Icon from '../components/Icon'
import Dalkong from '../components/Dalkong'
import type { Reward, SessionKind } from '../game/progress'

type Props = {
  kind: SessionKind
  reward: Reward
  correct: number
  total: number
  message: string
  onHome: () => void
}

const TITLES: Record<SessionKind, string> = {
  lesson: '레슨 완료',
  quest: '오늘의 퀘스트 완료',
  recovery: '하트 충전 완료',
  review: '복습 완료',
  retry: '오답 다시 풀기 완료',
  words: '단어 퀴즈 완료',
  weak: '약점 연습 완료',
  placement: '진단 테스트 결과',
  course: '오늘의 단어 완료',
}

export default function ResultScreen({ kind, reward, correct, total, message, onHome }: Props) {
  const levelUp = reward.levelAfter > reward.levelBefore
  const extended = reward.streakEvents.find((e) => e.kind === 'extended')
  const freezeEarned = reward.streakEvents.some((e) => e.kind === 'freeze-earned')

  if (kind === 'placement') {
    const units = reward.placement?.units ?? []
    return (
      <main className="screen result">
        <h1 className="title">{TITLES.placement}</h1>
        <p className="placement-score">
          {correct} / {total} 맞혔어요
        </p>
        <ul className="reward-list placement-list">
          {units.map((u) => (
            <li key={u.id} className={u.passed ? 'is-passed' : ''}>
              <span>{u.title}</span>
              <strong>{u.passed ? '건너뛰기 가능' : '배워요'}</strong>
            </li>
          ))}
        </ul>
        <p className="placement-note">건너뛸 수 있는 레슨도 열려만 있어요. 직접 끝내야 별과 단계 완료 선물을 받아요.</p>
        <div className="result-coach">
          <Dalkong size={90} mood="happy" pose="point" className="mascot" />
          <div className="coach-bubble">{message}</div>
        </div>
        <button className="big-button" onClick={onHome}>
          학습 지도 보기
        </button>
      </main>
    )
  }

  const cleared = reward.stagesCleared ?? []

  return (
    <main className="screen result">
      <Confetti pieces={levelUp || (reward.stagesCleared ?? []).length > 0 ? 80 : 40} />
      {levelUp && (
        <div className="levelup" role="status">
          레벨 업 <strong>Lv.{reward.levelAfter}</strong>
        </div>
      )}
      <h1 className="title">{TITLES[kind]}</h1>
      {cleared.map((c) => (
        <div key={c.id} className="stage-clear" role="status">
          <span className="stage-clear-medal"><Icon name="trophy" /></span>
          <strong>{c.title} 완료!</strong>
          <span>
            선물: 경험치 +{c.xp}, 조개 +{c.shells}
            {c.freeze ? ', 보호권 +1' : ''}
          </span>
        </div>
      ))}

      <ul className="reward-list">
        <li>
          <span><Icon name="bolt" /> 얻은 경험치</span>
          <strong>+{reward.xp} XP</strong>
        </li>
        {kind !== 'recovery' && (
          <li>
            <span><Icon name="target" /> 한 번에 맞힘</span>
            <strong>
              {correct} / {total}
            </strong>
          </li>
        )}
        {reward.shells > 0 && (
          <li>
            <span><Icon name="shell" /> 모은 조개</span>
            <strong>+{reward.shells}</strong>
          </li>
        )}
        {reward.heartsGained > 0 && (
          <li>
            <span><Icon name="heart" /> 하트 회복</span>
            <strong>+{reward.heartsGained}</strong>
          </li>
        )}
        {extended && extended.kind === 'extended' && (
          <li>
            <span><Icon name="flame" /> 연속 학습</span>
            <strong>{extended.count}일째</strong>
          </li>
        )}
        {freezeEarned && (
          <li>
            <span><Icon name="ice" /> 보호권 선물</span>
            <strong>+1</strong>
          </li>
        )}
        {reward.questCompletedNow && (
          <li>
            <span><Icon name="gift" /> 퀘스트 보너스</span>
            <strong>포함</strong>
          </li>
        )}
      </ul>

      <div className="result-coach">
        <Dalkong size={96} mood="happy" pose="cheer" className="mascot" />
        <div className="coach-bubble">{message}</div>
      </div>

      <button className="big-button" onClick={onHome}>
        계속
      </button>
    </main>
  )
}
