import LessonMap from '../components/LessonMap'
import type { Curriculum, Lesson } from '../content/types'
import type { SaveData } from '../storage/save'

type Props = {
  save: SaveData
  curriculum: Curriculum
  lessons: Lesson[]
  unlocked: Set<string>
  onStartLesson: (lesson: Lesson) => void
}

/** 학습 탭: 전체 학습 지도 */
export default function LearnScreen(props: Props) {
  return (
    <>
      <div className="page-head">
        <h1>📖 학습 지도</h1>
        <p>레슨을 하나 끝내면 다음 레슨이 열려요</p>
      </div>
      <LessonMap {...props} />
    </>
  )
}
