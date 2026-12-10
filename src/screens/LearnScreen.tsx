import LessonMap from '../components/LessonMap'
import type { Curriculum, Lesson } from '../content/types'
import type { SaveData } from '../storage/save'

type Props = {
  save: SaveData
  curriculum: Curriculum
  lessons: Lesson[]
  unlocked: Set<string>
  /** 진단 테스트로 건너뛸 수 있게 된 레슨 */
  placed: Set<string>
  /** 지금 할 차례인 레슨 */
  currentId: string | null
  onStartLesson: (lesson: Lesson) => void
  onOpenCards: (lesson: Lesson) => void
  onStartPlacement: () => void
}

/** 수준 진단 테스트 카드: 아직 안 봤으면 크게, 봤으면 결과와 "다시 보기" */
function PlacementCard({ save, onStart }: { save: SaveData; onStart: () => void }) {
  const bm = save.bookmarks.placement
  const result = save.placement
  if (bm) {
    return (
      <section className="placement-card" aria-label="수준 진단 테스트">
        <div className="placement-card-head">
          <span className="placement-card-icon">🧭</span>
          <div>
            <strong>수준 진단 테스트 푸는 중</strong>
            <span>🔖 {bm.answeredCount}문제 풀었어요. 이어서 풀어 볼까요?</span>
          </div>
        </div>
        <button className="big-button" onClick={onStart}>
          이어서 하기
        </button>
      </section>
    )
  }
  if (!result) {
    return (
      <section className="placement-card" aria-label="수준 진단 테스트">
        <div className="placement-card-head">
          <span className="placement-card-icon">🧭</span>
          <div>
            <strong>수준 진단 테스트</strong>
            <span>1단계 문제 12개 · 약 5분. 이미 아는 유닛은 건너뛸 수 있게 열어 줘요. 하트는 줄지 않아요!</span>
          </div>
        </div>
        <button className="big-button" onClick={onStart}>
          테스트 보기
        </button>
      </section>
    )
  }
  const passed = result.units.filter((u) => u.passed).length
  return (
    <section className="placement-card" aria-label="수준 진단 테스트 결과">
      <div className="placement-card-head">
        <span className="placement-card-icon">🧭</span>
        <div>
          <strong>진단 결과: {passed > 0 ? `${passed}개 유닛 건너뛰기 가능` : '처음부터 차근차근'}</strong>
          <span>실력이 늘었다고 느껴지면 다시 봐도 돼요. 한 번 열린 레슨은 닫히지 않아요.</span>
        </div>
      </div>
      <button className="big-button soft" onClick={onStart}>
        테스트 다시 하기
      </button>
    </section>
  )
}

/** 학습 탭: 전체 학습 지도 */
export default function LearnScreen({ onStartPlacement, ...props }: Props) {
  return (
    <>
      <div className="page-head">
        <h1>📖 학습 지도</h1>
        <p>레슨을 하나 끝내면 다음 레슨이 열려요. 끝낸 레슨은 📖로 설명만 다시 볼 수 있어요</p>
      </div>
      <PlacementCard save={props.save} onStart={onStartPlacement} />
      <LessonMap {...props} />
    </>
  )
}
