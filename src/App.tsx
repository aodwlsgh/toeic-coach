import { useEffect, useState } from 'react'
import { coach, lessons } from './content'
import { pick } from './engine/grade'
import type { SessionState } from './engine/session'
import HomeScreen from './screens/HomeScreen'
import LessonScreen from './screens/LessonScreen'
import ResultScreen from './screens/ResultScreen'
import { addAnswers, completeLesson, loadSave, writeSave, type SaveData } from './storage/save'
import './App.css'

/** iPhone 홈 화면 아이콘으로 열렸는지 확인 */
function isInstalled(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

type Screen =
  | { name: 'home' }
  | { name: 'lesson'; round: number }
  | { name: 'result'; correct: number; total: number; message: string }

export default function App() {
  const lesson = lessons[0]
  const [save, setSave] = useState<SaveData>(() => loadSave(window.localStorage, new Date()).data)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [saveFailed, setSaveFailed] = useState(false)

  // 화면이 바뀌면 맨 위부터 보여 준다
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen])

  const finish = (session: SessionState) => {
    const now = new Date()
    const updated = completeLesson(addAnswers(save, session.records), lesson.id, session.firstTryCorrect, session.total, now)
    setSave(updated)
    setSaveFailed(!writeSave(window.localStorage, updated))
    const good = session.firstTryCorrect >= Math.ceil(session.total * 0.7)
    setScreen({
      name: 'result',
      correct: session.firstTryCorrect,
      total: session.total,
      message: pick(good ? coach.finishGood : coach.finishOkay, Math.random),
    })
  }

  /** 중간에 그만두면 푼 데까지만 기록한다 (레슨 완료 표시와 보상은 없음) */
  const quit = (session: SessionState) => {
    if (session.records.length > 0) {
      const updated = addAnswers(save, session.records)
      setSave(updated)
      setSaveFailed(!writeSave(window.localStorage, updated))
    }
    setScreen({ name: 'home' })
  }

  const startLesson = () => setScreen({ name: 'lesson', round: Date.now() })

  return (
    <>
      {saveFailed && <p className="warning">⚠️ 기록 저장에 실패했어요. 저장 공간을 확인해 주세요.</p>}
      {screen.name === 'home' && (
        <HomeScreen lesson={lesson} save={save} installed={isInstalled()} onStart={startLesson} />
      )}
      {screen.name === 'lesson' && (
        <LessonScreen
          key={screen.round}
          lesson={lesson}
          coach={coach}
          onFinish={finish}
          onQuit={quit}
        />
      )}
      {screen.name === 'result' && (
        <ResultScreen
          correct={screen.correct}
          total={screen.total}
          message={screen.message}
          onRetry={startLesson}
          onHome={() => setScreen({ name: 'home' })}
        />
      )}
    </>
  )
}
