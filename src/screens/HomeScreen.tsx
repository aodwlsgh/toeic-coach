import Dalkong from '../components/Dalkong'
import LessonMap from '../components/LessonMap'
import StatusBar from '../components/StatusBar'
import type { Curriculum, Lesson } from '../content/types'
import { DAILY_QUEST_SIZE } from '../game/quest'
import { applyUpdate, checkForUpdate, useUpdateStatus, type UpdateStatus } from '../pwa/appUpdate'
import type { SaveData } from '../storage/save'

type Props = {
  save: SaveData
  curriculum: Curriculum
  lessons: Lesson[]
  unlocked: Set<string>
  questSize: number
  coachMessage: string
  installed: boolean
  onStartQuest: () => void
  onStartRecovery: () => void
  onStartLesson: (lesson: Lesson) => void
  onToggleSound: () => void
}

export default function HomeScreen(props: Props) {
  const { save, questSize, coachMessage, installed } = props
  const update = useUpdateStatus()
  const questDone = save.daily.questDone
  const noHearts = save.hearts === 0
  const minutes = Math.max(5, Math.round(questSize))
  const questBm = save.bookmarks.quest
  const recoveryBm = save.bookmarks.recovery

  return (
    <main className="screen home">
      <StatusBar
        streak={save.streak.count}
        freezes={save.streak.freezes}
        hearts={save.hearts}
        xp={save.xp}
        sound={save.settings.sound}
        onToggleSound={props.onToggleSound}
      />

      {update === 'ready' && (
        <div className="update-banner" role="status">
          <span>🎁 새 버전이 도착했어요!</span>
          <button className="update-now" onClick={applyUpdate}>
            지금 바꾸기
          </button>
        </div>
      )}

      <div className="home-coach">
        <Dalkong size={96} mood={noHearts ? 'sad' : questDone ? 'happy' : 'normal'} className="mascot" />
        <div className="coach-bubble">{coachMessage}</div>
      </div>

      <section className={`quest-card ${questDone ? 'is-done' : ''}`}>
        <p className="quest-label">📜 오늘의 퀘스트</p>
        {noHearts ? (
          <>
            <h2>하트가 다 떨어졌어요</h2>
            <p>틀렸던 문제를 다시 풀면 하트가 돌아와요 ❤️</p>
            <button className="big-button" onClick={props.onStartRecovery}>
              {recoveryBm ? '하트 충전 이어서 하기' : '하트 충전 퀘스트'}
            </button>
          </>
        ) : questDone ? (
          <>
            <h2>오늘 퀘스트 완료! ✅</h2>
            <p>오늘 {save.daily.xp} XP를 모았어요. 내일도 만나요!</p>
            <button className="text-button" onClick={props.onStartQuest}>
              한 번 더 연습하기
            </button>
          </>
        ) : (
          <>
            <h2>문제 {questSize}개 풀기</h2>
            <p>
              약 {minutes}분 · 완료하면 보너스 XP 🎁
              {questSize < DAILY_QUEST_SIZE && <span className="quest-note"> (문제가 더 생기면 {DAILY_QUEST_SIZE}개가 돼요)</span>}
            </p>
            {questBm && <ResumeNote done={questBm.answeredCount} left={questBm.queue.length} />}
            <button className="big-button" onClick={props.onStartQuest}>
              {questBm ? '이어서 하기' : '퀘스트 시작'}
            </button>
          </>
        )}
      </section>

      <LessonMap
        curriculum={props.curriculum}
        lessons={props.lessons}
        save={save}
        unlocked={props.unlocked}
        onStartLesson={props.onStartLesson}
      />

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

/** "지난번에 여기까지 풀었어요" 표시 */
function ResumeNote({ done, left }: { done: number; left: number }) {
  return (
    <div className="resume-note">
      <span>🔖 지난번에 {done}문제 풀었어요</span>
      <div className="resume-bar">
        <div className="resume-fill" style={{ width: `${(done / (done + left)) * 100}%` }} />
      </div>
    </div>
  )
}

const UPDATE_MESSAGES: Partial<Record<UpdateStatus, string>> = {
  checking: '확인하는 중…',
  latest: '✅ 지금 최신 버전이에요',
  offline: '📶 인터넷 연결을 확인해 주세요',
  unsupported: '홈 화면 앱을 껐다 켜 주세요',
}
