import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { coach, curriculum, lessons, lessonsInOrder, questionPool, unlockedLessonIds } from './content'
import type { Lesson, Question } from './content/types'
import { pick } from './engine/grade'
import { resumeSession, startSession, toBookmark, type AnswerRecord, type SessionState } from './engine/session'
import {
  answerAndBookmark,
  bookmarkKey,
  createBookmark,
  finishBookmark,
  settleOnOpen,
  type Reward,
  type SessionKind,
} from './game/progress'
import { buildDailyQuest, buildRecoveryQuest } from './game/quest'
import type { StreakEvent } from './game/streak'
import HeartsOutScreen from './screens/HeartsOutScreen'
import HomeScreen from './screens/HomeScreen'
import LessonScreen from './screens/LessonScreen'
import ResultScreen from './screens/ResultScreen'
import { playSfx } from './sound/sfx'
import { loadSave, writeSave, type SaveData } from './storage/save'
import './App.css'

/** iPhone 홈 화면 아이콘으로 열렸는지 확인 */
function isInstalled(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

type Screen =
  | { name: 'home' }
  | { name: 'play'; kind: SessionKind; key: string; session: SessionState; round: number }
  | { name: 'result'; kind: SessionKind; reward: Reward; correct: number; total: number; message: string }
  | { name: 'hearts-out' }

/** 모든 레슨의 문제를 id로 찾기 (책갈피 이어 풀기용) */
const questionById = new Map(lessons.flatMap((l) => l.questions.map((q) => [q.id, q] as const)))

/** 앱을 열 때 달콩이가 할 말 */
function greeting(save: SaveData, events: StreakEvent[]): string {
  const used = events.find((e) => e.kind === 'freeze-used')
  if (used && used.kind === 'freeze-used') return `🧊 보호권 ${used.used}개로 연속 기록을 지켰어요! 오늘도 이어 가요`
  const broken = events.find((e) => e.kind === 'broken')
  if (broken && broken.kind === 'broken') return `연속 기록이 끊겼지만 괜찮아요! 오늘부터 다시 시작해요 🔥`
  if (save.hearts === 0) return '하트를 먼저 채워 볼까요? 틀렸던 문제를 다시 풀면 돼요 ❤️'
  if (save.daily.questDone) return '오늘 퀘스트 완료! 정말 대단해요 🐚'
  if (save.streak.count > 0) return `연속 ${save.streak.count}일째! 오늘도 퀘스트 하나 해 볼까요? 🔥`
  return '안녕하세요! 오늘의 퀘스트부터 시작해 봐요 🐚'
}

/** 앱을 열 때: 불러오기 → 이사(버전 업) → 빼먹은 날 처리 → 바로 저장 */
function loadInitial(): { save: SaveData; events: StreakEvent[]; saved: boolean } {
  const now = new Date()
  const loaded = loadSave(window.localStorage, now).data
  const { save, events } = settleOnOpen(loaded, now)
  return { save, events, saved: writeSave(window.localStorage, save) }
}

export default function App() {
  const [initial] = useState(loadInitial)
  const [save, setSave] = useState<SaveData>(initial.save)
  const [coachMessage, setCoachMessage] = useState(() => greeting(initial.save, initial.events))
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [saveFailed, setSaveFailed] = useState(!initial.saved)
  // 이벤트(다른 앱 갔다 오기 등)에서 최신 일기장을 읽기 위한 메모
  const saveRef = useRef(initial.save)

  /** 일기장을 바꾸고 바로 폰에 저장 */
  const commit = useCallback((next: SaveData) => {
    saveRef.current = next
    setSave(next)
    setSaveFailed(!writeSave(window.localStorage, next))
  }, [])

  // 다른 앱에 갔다가 돌아왔을 때 날짜가 바뀌었으면 처리 (새벽 4시 기준)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      const { save: settled, events } = settleOnOpen(saveRef.current, new Date())
      if (settled === saveRef.current) return
      commit(settled)
      setCoachMessage(greeting(settled, events))
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [commit])

  // 화면이 바뀌면 맨 위부터 보여 준다
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const completed = useMemo(() => new Set(Object.keys(save.lessons)), [save.lessons])
  const unlocked = useMemo(() => unlockedLessonIds(completed), [completed])
  const pool = useMemo(() => questionPool(completed), [completed])
  const questSize = Math.min(pool.length, 15)

  /**
   * 레슨/퀘스트 시작: 책갈피가 있으면 이어서, 없으면 새로.
   * build는 새로 시작할 때만 문제를 고른다.
   */
  const play = (kind: SessionKind, build: () => Question[], lessonId?: string) => {
    const current = saveRef.current
    if (kind !== 'recovery' && current.hearts === 0) {
      setScreen({ name: 'hearts-out' })
      return
    }
    const key = bookmarkKey(kind, lessonId)
    const saved = current.bookmarks[key]
    const resumed = saved ? resumeSession(saved, (id) => questionById.get(id)) : null
    if (resumed && !resumed.finished) {
      setScreen({ name: 'play', kind, key, session: resumed, round: Date.now() })
      return
    }
    const session = startSession(build())
    commit(createBookmark(current, kind, lessonId, toBookmark(session), new Date()))
    setScreen({ name: 'play', kind, key, session, round: Date.now() })
  }

  const startQuest = () => play('quest', () => buildDailyQuest(pool, saveRef.current.history, Math.random))
  const startRecovery = () => play('recovery', () => buildRecoveryQuest(pool, saveRef.current.history))
  const startLesson = (lesson: Lesson) => play('lesson', () => lesson.questions, lesson.id)

  /** 문제 하나 풀 때마다 바로 저장 */
  const answered = (key: string, record: AnswerRecord, session: SessionState) => {
    commit(answerAndBookmark(saveRef.current, key, record, toBookmark(session), new Date()))
  }

  const finish = (kind: SessionKind, key: string, session: SessionState) => {
    const result = finishBookmark(saveRef.current, key, new Date())
    if (!result) {
      setScreen({ name: 'home' })
      return
    }
    const { save: next, reward } = result
    commit(next)
    playSfx(reward.levelAfter > reward.levelBefore ? 'levelup' : 'complete', next.settings.sound)
    const good = session.firstTryCorrect >= Math.ceil(session.total * 0.7)
    const message =
      kind === 'recovery'
        ? '하트가 돌아왔어요! 다시 힘내서 가 봐요 💪'
        : pick(good ? coach.finishGood : coach.finishOkay, Math.random)
    setCoachMessage(greeting(next, []))
    setScreen({ name: 'result', kind, reward, correct: session.firstTryCorrect, total: session.total, message })
  }

  /** 중간에 멈춤: 이미 문제마다 저장했으니 화면만 바꾼다 */
  const pause = (next: Screen) => {
    setCoachMessage(greeting(saveRef.current, []))
    setScreen(next)
  }

  return (
    <>
      {saveFailed && <p className="warning">⚠️ 기록 저장에 실패했어요. 저장 공간을 확인해 주세요.</p>}
      {screen.name === 'home' && (
        <HomeScreen
          save={save}
          curriculum={curriculum}
          lessons={lessonsInOrder}
          unlocked={unlocked}
          questSize={questSize}
          coachMessage={coachMessage}
          installed={isInstalled()}
          onStartQuest={startQuest}
          onStartRecovery={startRecovery}
          onStartLesson={startLesson}
          onToggleSound={() => {
            const cur = saveRef.current
            commit({ ...cur, settings: { ...cur.settings, sound: !cur.settings.sound } })
          }}
        />
      )}
      {screen.name === 'play' && (
        <LessonScreen
          key={screen.round}
          kind={screen.kind}
          initialSession={screen.session}
          coach={coach}
          hearts={save.hearts}
          sound={save.settings.sound}
          onAnswered={(record, s) => answered(screen.key, record, s)}
          onFinish={(s) => finish(screen.kind, screen.key, s)}
          onQuit={() => pause({ name: 'home' })}
          onHeartsOut={() => pause({ name: 'hearts-out' })}
        />
      )}
      {screen.name === 'result' && (
        <ResultScreen
          kind={screen.kind}
          reward={screen.reward}
          correct={screen.correct}
          total={screen.total}
          message={screen.message}
          onHome={() => setScreen({ name: 'home' })}
        />
      )}
      {screen.name === 'hearts-out' && (
        <HeartsOutScreen
          resumeCount={save.bookmarks.recovery?.answeredCount}
          onRecover={startRecovery}
          onHome={() => setScreen({ name: 'home' })}
        />
      )}
    </>
  )
}
