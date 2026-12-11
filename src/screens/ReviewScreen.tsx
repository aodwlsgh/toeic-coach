import Dalkong from '../components/Dalkong'
import { addDays } from '../game/stats'
import { boxCounts, MASTERED_BOX, type ReviewCard } from '../game/review'
import type { SaveData } from '../storage/save'
import type { ReactNode } from 'react'

type Props = {
  save: SaveData
  today: string
  dueCount: number
  cards: Map<string, ReviewCard>
  onStartReview: () => void
  /** 약점 리포트 (기억 상자 위에 보여 줌) */
  report?: ReactNode
}

const BOX_LABELS = ['1일', '3일', '7일', '14일', '30일']

/** 리뷰 테스트: 복습 날이 된 문제 풀기 + 기억 상자 */
export default function ReviewScreen({ save, today, dueCount, cards, onStartReview, report }: Props) {
  const bm = save.bookmarks.review
  const counts = boxCounts(cards)
  const upcoming = [...cards.values()].filter((c) => c.due !== null && c.due > today).map((c) => c.due!)
  const nextDay = upcoming.length ? upcoming.reduce((a, b) => (a < b ? a : b)) : null
  const nextCount = upcoming.filter((d) => d === nextDay).length

  return (
    <>
      <div className="page-head">
        <h1>🎯 리뷰 테스트</h1>
        <p>잊어버릴 때쯤 다시 풀면 오래 기억해요</p>
      </div>

      {dueCount > 0 || bm ? (
        <section className="mission-card review-card">
          <p className="mission-label">🧠 오늘의 복습</p>
          <h2>{bm ? `복습 ${bm.answeredCount}/${bm.total}` : `복습할 문제 ${dueCount}개`}</h2>
          <p className="mission-sub">틀려도 하트가 줄지 않아요. 맞히면 하트 +1 ❤️</p>
          <button className="big-button" onClick={onStartReview}>
            {bm ? '이어서 하기' : '복습 시작'} <span aria-hidden="true">›</span>
          </button>
        </section>
      ) : (
        <div className="empty">
          <Dalkong size={110} mood="happy" pose="cheer" />
          <p>
            <b>오늘 복습 끝! 🎉</b>
          </p>
          <p className="small-note">
            {nextDay
              ? `다음 복습: ${nextDay === addDays(today, 1) ? '내일' : nextDay.slice(5).replace('-', '월 ') + '일'} ${nextCount}개`
              : '문제를 풀면 복습 일정이 자동으로 생겨요'}
          </p>
        </div>
      )}

      {report}

      <section className="setting-card">
        <h2>📦 기억 상자</h2>
        <p className="small-note">맞힐 때마다 오른쪽 칸으로 옮겨 가고, 틀리면 맨 왼쪽(1일) 칸으로 돌아와요.</p>
        <ol className="boxes">
          {BOX_LABELS.map((label, i) => (
            <li key={label} className="box">
              <b>{counts[i]}</b>
              <span>{label} 뒤</span>
            </li>
          ))}
          <li className="box is-master">
            <b>{counts[MASTERED_BOX]}</b>
            <span>🏆 졸업</span>
          </li>
        </ol>
      </section>
    </>
  )
}
