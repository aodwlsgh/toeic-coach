import type { CourseLevelProgress } from '../game/course'

type Props = {
  /** 다음에 배울 새 단어 수 (0이면 코스의 단어를 다 배움) */
  newCount: number
  /** 오늘 이미 새로 배운 단어 수 */
  learnedToday: number
  /** 다시 풀 단어 수 */
  dueCount: number
  /** 멈춘 확인 퀴즈 (있으면 이어 풀기만 보여 준다) */
  paused: { answered: number; total: number } | null
  progress: CourseLevelProgress[]
  /** 코스를 다 배웠을 때 보여 줄 안내 (예: 목표를 바꾸면 단어가 더 열린다) */
  moreHint?: string
  onLearn: () => void
  onQuiz: () => void
}

/** 리뷰 탭 맨 위: 단어 코스 (새 단어 10개씩, 하루 제한 없음 + 복습) */
export default function CourseCard({ newCount, learnedToday, dueCount, paused, progress, moreHint, onLearn, onQuiz }: Props) {
  const seen = progress.reduce((n, p) => n + p.seen, 0)
  const total = progress.reduce((n, p) => n + p.total, 0)
  const done = !paused && newCount === 0 && dueCount === 0

  return (
    <section className={`mission-card course-card ${done ? 'is-done' : ''}`}>
      <p className="mission-label">단어 코스</p>
      {paused ? (
        <>
          <h2>단어 퀴즈 {paused.answered}/{paused.total}</h2>
          <p className="mission-sub">멈춘 곳부터 이어서 풀어요.</p>
          <button className="big-button" onClick={onQuiz}>
            이어서 하기 <span aria-hidden="true">›</span>
          </button>
        </>
      ) : newCount > 0 ? (
        <>
          <h2>{learnedToday > 0 ? `새 단어 ${newCount}개 더` : `오늘의 새 단어 ${newCount}개`}</h2>
          <p className="mission-sub">
            {learnedToday > 0 ? `오늘 ${learnedToday}개 배웠어요. 더 하고 싶으면 계속해요.` : '뜻과 예문을 보고, 바로 퀴즈로 확인해요.'}
            {dueCount > 0 && ` 복습할 단어 ${dueCount}개도 함께 나와요.`}
          </p>
          <button className="big-button" onClick={onLearn}>
            {learnedToday > 0 ? '10개 더 배우기' : '단어 배우기'} <span aria-hidden="true">›</span>
          </button>
        </>
      ) : dueCount > 0 ? (
        <>
          <h2>복습할 단어 {dueCount}개</h2>
          <p className="mission-sub">잊을 때쯤 다시 풀면 오래 기억해요. 틀려도 하트가 줄지 않아요.</p>
          <button className="big-button" onClick={onQuiz}>
            단어 복습 <span aria-hidden="true">›</span>
          </button>
        </>
      ) : (
        <>
          <h2>오늘 단어 공부 끝</h2>
          <p className="mission-sub">코스의 단어를 모두 배웠어요!</p>
        </>
      )}

      <div className="course-progress" aria-label={`배운 단어 ${seen}개, 전체 ${total}개`}>
        <p className="course-total">
          배운 단어 <b>{seen}</b> / {total}
        </p>
        <ul className="course-levels">
          {progress.map((p) => (
            <li key={p.id}>
              <span className="course-level-name">{p.title}</span>
              <span className="course-bar" aria-hidden="true">
                <span className="course-bar-seen" style={{ width: `${(p.seen / p.total) * 100}%` }} />
                <span className="course-bar-mastered" style={{ width: `${(p.mastered / p.total) * 100}%` }} />
              </span>
              <span className="course-level-count">
                {p.seen}/{p.total}
              </span>
            </li>
          ))}
        </ul>
        {newCount === 0 && moreHint && <p className="small-note course-more">{moreHint}</p>}
        <p className="small-note course-legend">
          <span className="legend-dot is-seen" aria-hidden="true" /> 배움 <span className="legend-dot is-mastered" aria-hidden="true" /> 다 외움(30일 복습까지 통과)
        </p>
      </div>
    </section>
  )
}
