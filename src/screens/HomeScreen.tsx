import Dalkong from '../components/Dalkong'
import type { Lesson } from '../content/types'
import type { SaveData } from '../storage/save'

type Props = {
  lesson: Lesson
  save: SaveData
  installed: boolean
  onStart: () => void
}

export default function HomeScreen({ lesson, save, installed, onStart }: Props) {
  const record = save.lessons[lesson.id]
  return (
    <main className="screen home">
      <div className="bubble">안녕하세요! 오늘도 같이 공부해요 🐚</div>
      <Dalkong size={180} className="mascot" />

      <section className="lesson-card">
        <h2>{lesson.title}</h2>
        <p>문제 {lesson.questions.length}개 · 약 5분</p>
        {record && (
          <p className="lesson-record">
            최고 기록 {record.bestCorrect}/{record.total} · {record.timesCompleted}번 완료
          </p>
        )}
        <button className="big-button" onClick={onStart}>
          {record ? '다시 풀기' : '시작하기'}
        </button>
      </section>

      {!installed && <p className="status">📌 기록은 홈 화면 아이콘으로 열었을 때만 이어져요</p>}
      <p className="version">
        v{__APP_VERSION__} · {__BUILD_ID__}
      </p>
    </main>
  )
}
