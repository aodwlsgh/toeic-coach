import { useMemo, useState } from 'react'
import ChoiceAnswer from '../components/ChoiceAnswer'
import CoachBubble from '../components/CoachBubble'
import OrderAnswer from '../components/OrderAnswer'
import type { CoachLines, Question } from '../content/types'
import { isReviewKind, type SessionKind } from '../game/progress'
import { playSfx } from '../sound/sfx'
import { correctAnswerText, pick, shuffleWords, type UserAnswer } from '../engine/grade'
import { currentQuestion, goNext, progress, submitAnswer, type AnswerRecord, type SessionState } from '../engine/session'

type Props = {
  kind: SessionKind
  /** 처음 시작하거나 책갈피에서 이어 가는 상태 */
  initialSession: SessionState
  coach: CoachLines
  hearts: number
  sound: boolean
  /** 문제 하나를 풀 때마다 (바로 저장) */
  onAnswered: (record: AnswerRecord, session: SessionState) => void
  onFinish: (session: SessionState) => void
  onQuit: () => void
  /** 하트가 0이 됐을 때 */
  onHeartsOut: () => void
}

export default function LessonScreen(props: Props) {
  const { kind, initialSession, coach, hearts, sound, onAnswered, onFinish, onQuit, onHeartsOut } = props
  const [session, setSession] = useState(initialSession)
  const usesHearts = !isReviewKind(kind)
  // 문제가 바뀔 때마다 고른 답을 초기화하기 위해 "몇 번째로 푸는 중인지"를 열쇠로 쓴다
  const turn = session.answeredCount - (session.phase === 'feedback' ? 1 : 0)
  const question = currentQuestion(session)
  const [coachLine, setCoachLine] = useState('')

  if (!question) return null

  const check = (answer: UserAnswer) => {
    const next = submitAnswer(session, answer, new Date())
    setCoachLine(pick(next.lastCorrect ? coach.praise : coach.encourage, Math.random))
    playSfx(next.lastCorrect ? 'correct' : 'wrong', sound)
    onAnswered(next.records[next.records.length - 1], next)
    setSession(next)
    // 작은 화면에서도 코치의 칭찬/힌트가 보이도록 맨 위로
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const next = () => {
    const after = goNext(session)
    if (after.finished) onFinish(after)
    else if (usesHearts && hearts === 0) onHeartsOut()
    else setSession(after)
    window.scrollTo({ top: 0 })
  }

  const quit = () => {
    if (window.confirm('잠깐 멈출까요?\n지금까지 푼 문제는 저장돼요. 다음에 누르면 이어서 풀 수 있어요.')) onQuit()
  }

  return (
    <main className="screen lesson">
      <header className="lesson-top">
        <button className="icon-button" onClick={quit} aria-label="그만두기">
          ✕
        </button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress(session) * 100)}>
          <div className="progress-fill" style={{ width: `${progress(session) * 100}%` }} />
        </div>
        {usesHearts ? (
          <span key={hearts} className={`lesson-hearts ${hearts <= 1 ? 'is-low' : ''}`} aria-label={`하트 ${hearts}개`}>
            ❤️ {hearts}
          </span>
        ) : kind === 'recovery' ? (
          <span className="lesson-hearts recovery" aria-label="하트 충전 중">
            ❤️ +{session.records.filter((r) => r.ok).length}
          </span>
        ) : (
          <span key={hearts} className="lesson-hearts recovery" aria-label={`복습 중: 틀려도 하트가 줄지 않아요. 하트 ${hearts}개`}>
            ❤️ {hearts}
          </span>
        )}
      </header>

      <QuestionTurn
        key={`${turn}-${question.id}`}
        question={question}
        session={session}
        coachLine={coachLine}
        isRetry={session.queue[0].retry > 0}
        onCheck={check}
        onNext={next}
      />
    </main>
  )
}

type TurnProps = {
  question: Question
  session: SessionState
  coachLine: string
  isRetry: boolean
  onCheck: (answer: UserAnswer) => void
  onNext: () => void
}

/** 문제 하나를 푸는 화면 (문제가 바뀌면 새로 만들어져서 고른 답이 초기화된다) */
function QuestionTurn({ question, session, coachLine, isRetry, onCheck, onNext }: TurnProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const bank = useMemo(
    () => (question.type === 'order' ? shuffleWords(question.words, Math.random) : []),
    [question],
  )
  const feedback = session.phase === 'feedback'
  const correct = session.lastCorrect

  const canCheck = question.type === 'order' ? picked.length === bank.length : selected !== null
  const check = () => {
    if (question.type === 'order') onCheck({ kind: 'order', words: picked.map((i) => bank[i]) })
    else if (selected !== null) onCheck({ kind: 'choice', index: selected })
  }

  return (
    <>
      <CoachBubble mood={!feedback ? 'normal' : correct ? 'happy' : 'sad'}>
        {!feedback && (
          <>
            {isRetry && <span className="retry-tag">🔁 다시 도전</span>}
            {question.prompt}
          </>
        )}
        {feedback && correct && coachLine}
        {feedback && !correct && (
          <>
            {coachLine}
            <span className="coach-hint">💡 {question.hint}</span>
          </>
        )}
      </CoachBubble>

      <section className="question">
        {question.type === 'choice' && <p className="question-main">{question.question}</p>}
        {question.type === 'blank' && (
          <>
            <p className="question-sentence">
              {question.sentence.split('___').map((part, i) =>
                i === 0 ? (
                  part
                ) : (
                  <span key={i}>
                    <span className="blank">{selected !== null ? question.choices[selected] : '    '}</span>
                    {part}
                  </span>
                ),
              )}
            </p>
            <p className="question-translation">{question.translation}</p>
          </>
        )}
        {question.type === 'order' && <p className="question-translation big">{question.translation}</p>}

        {question.type === 'order' ? (
          <OrderAnswer bank={bank} picked={picked} ending={question.ending} locked={feedback} onChange={setPicked} />
        ) : (
          <ChoiceAnswer
            choices={question.choices}
            selected={selected}
            reveal={feedback ? { answer: question.answer } : null}
            onSelect={setSelected}
          />
        )}
      </section>

      <footer className={`action-bar ${feedback ? (correct ? 'is-correct' : 'is-wrong') : ''}`}>
        {feedback && (
          <div className="feedback">
            <p className="feedback-title">{correct ? '⭕ 정답이에요!' : '❌ 아쉬워요'}</p>
            {!correct && <p className="feedback-answer">정답: {correctAnswerText(question)}</p>}
            <p className="feedback-explain">{question.explanation}</p>
          </div>
        )}
        {feedback ? (
          <button className="big-button" onClick={onNext} autoFocus>
            계속
          </button>
        ) : (
          <button className="big-button" onClick={check} disabled={!canCheck}>
            확인
          </button>
        )}
      </footer>
    </>
  )
}
