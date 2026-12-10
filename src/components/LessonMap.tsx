import type { Curriculum, Lesson } from '../content/types'
import type { SaveData } from '../storage/save'

type Props = {
  curriculum: Curriculum
  lessons: Lesson[]
  save: SaveData
  unlocked: Set<string>
  /** 진단 테스트로 건너뛸 수 있게 된 레슨 */
  placed: Set<string>
  /** 지금 할 차례인 레슨 (숨 쉬듯 움직이는 동그라미) */
  currentId: string | null
  onStartLesson: (lesson: Lesson) => void
  /** 끝낸 레슨의 설명 카드만 다시 보기 */
  onOpenCards: (lesson: Lesson) => void
}

/** 학습 지도: 단계 → 유닛 → 레슨 동그라미 */
/** 동그라미마다 지그재그 위치 번호(0~3)를 미리 정해 둔다 */
function zigzagOffsets(curriculum: Curriculum): Map<string, number> {
  const offsets = new Map<string, number>()
  let i = 0
  for (const stage of curriculum.stages) {
    for (const unit of stage.units) {
      if (unit.lessons.length === 0) offsets.set(unit.id, i++ % 4)
      for (const id of unit.lessons) offsets.set(id, i++ % 4)
    }
  }
  return offsets
}

export default function LessonMap({ curriculum, lessons, save, unlocked, placed, currentId, onStartLesson, onOpenCards }: Props) {
  const offsets = zigzagOffsets(curriculum)
  return (
    <section className="map" aria-label="학습 지도">
      {curriculum.stages.map((stage) => (
        <div key={stage.id} className="map-stage">
          <h2 className="map-stage-title">{stage.title}</h2>
          {stage.units.map((unit) => (
            <div key={unit.id} className="map-unit">
              <h3 className="map-unit-title">{unit.title}</h3>
              <div className="map-nodes">
                {unit.lessons.length === 0 && (
                  <div className={`map-node-wrap offset-${offsets.get(unit.id)}`}>
                    <div className="map-node is-soon" aria-label="준비 중">🚧</div>
                    <span className="map-node-label">준비 중</span>
                  </div>
                )}
                {unit.lessons.map((id) => {
                  const lesson = lessons.find((l) => l.id === id)
                  if (!lesson) return null
                  const done = Boolean(save.lessons[id])
                  const open = unlocked.has(id)
                  const bm = save.bookmarks[`lesson:${id}`]
                  const skippable = !done && placed.has(id) && id !== currentId
                  const state = done ? 'is-done' : !open ? 'is-locked' : skippable ? 'is-open' : id === currentId ? 'is-current' : 'is-open'
                  return (
                    <div key={id} className={`map-node-wrap offset-${offsets.get(id)}`}>
                      <button
                        className={`map-node ${state}`}
                        disabled={!open}
                        onClick={() => onStartLesson(lesson)}
                        aria-label={`${lesson.title} ${done ? '완료' : open ? '시작하기' : '잠김'}`}
                      >
                        {done ? '⭐' : !open ? '🔒' : lesson.story ? '📖' : '▶'}
                      </button>
                      <span className="map-node-label">{lesson.title}</span>
                      {skippable && <span className="map-node-skip">✅ 건너뛰기 가능</span>}
                      {bm && (
                        <span className="map-node-resume">
                          🔖 이어서 {bm.answeredCount}/{bm.answeredCount + bm.queue.length}
                        </span>
                      )}
                      {done && ((lesson.cards && lesson.cards.length > 0) || lesson.story) && (
                        <button className="map-node-cards" onClick={() => onOpenCards(lesson)}>
                          {lesson.story ? '📖 다시 읽기' : '📖 카드 보기'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}
