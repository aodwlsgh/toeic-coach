import LessonMap from '../components/LessonMap'
import type { Curriculum, Lesson } from '../content/types'
import type { SaveData } from '../storage/save'

type Props = {
  save: SaveData
  curriculum: Curriculum
  lessons: Lesson[]
  unlocked: Set<string>
  onStartLesson: (lesson: Lesson) => void
  onOpenCards: (lesson: Lesson) => void
}

/** 학습 탭: 전체 학습 지도 */
export default function LearnScreen(props: Props) {
  return (
    <>
      <div className="page-head">
        <h1>📖 학습 지도</h1>
        <p>레슨을 하나 끝내면 다음 레슨이 열려요. 끝낸 레슨은 📖로 설명만 다시 볼 수 있어요</p>
      </div>
      <LessonMap {...props} />
    </>
  )
}
