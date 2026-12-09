import Dalkong from '../components/Dalkong'
import { applyUpdate, checkForUpdate, useUpdateStatus, type UpdateStatus } from '../pwa/appUpdate'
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
  const update = useUpdateStatus()
  return (
    <main className="screen home">
      {update === 'ready' && (
        <div className="update-banner" role="status">
          <span>🎁 새 버전이 도착했어요!</span>
          <button className="update-now" onClick={applyUpdate}>
            지금 바꾸기
          </button>
        </div>
      )}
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
      <div className="version">
        <span>
          v{__APP_VERSION__} · {__BUILD_ID__}
        </span>
        {update === 'ready' ? (
          <button className="update-now" onClick={applyUpdate}>
            🎁 새 버전으로 바꾸기
          </button>
        ) : (
          <button className="update-check" onClick={() => void checkForUpdate()} disabled={update === 'checking'}>
            🔄 업데이트 확인
          </button>
        )}
        {UPDATE_MESSAGES[update] && <span className="update-message">{UPDATE_MESSAGES[update]}</span>}
      </div>
    </main>
  )
}

const UPDATE_MESSAGES: Partial<Record<UpdateStatus, string>> = {
  checking: '확인하는 중…',
  latest: '✅ 지금 최신 버전이에요',
  offline: '📶 인터넷 연결을 확인해 주세요',
  unsupported: '홈 화면 앱을 껐다 켜 주세요',
}
