import { useEffect, useMemo, useRef, useState } from 'react'
import { useCoach } from '../components/dalkong-look'
import Icon from '../components/Icon'
import ChoiceAnswer from '../components/ChoiceAnswer'
import CoachBubble from '../components/CoachBubble'
import ConceptCards from '../components/ConceptCards'
import StoryReader from '../components/StoryReader'
import OrderAnswer from '../components/OrderAnswer'
import SpeakButton from '../components/SpeakButton'
import TappableText from '../components/WordTap'
import type { CoachLines, Lesson, Question, Story, Talk } from '../content/types'
import { usesHearts as kindUsesHearts, type SessionKind } from '../game/progress'
import { playSfx } from '../sound/sfx'
import { speak, speakLines, speechSupported } from '../sound/speech'
import { answerSpeech, correctAnswerText, pick, questionSpeech, shuffleOrder, shuffleWords, type UserAnswer } from '../engine/grade'
import { currentQuestion, goNext, progress, submitAnswer, type AnswerRecord, type SessionState } from '../engine/session'
import { BLANK, fillBlank, passageBlankLine } from '../content/passage.ts'

type Props = {
  kind: SessionKind
  /** 처음 시작하거나 책갈피에서 이어 가는 상태 */
  initialSession: SessionState
  coach: CoachLines
  hearts: number
  sound: boolean
  /** 답을 확인하면 정답 영어를 자동으로 읽어 줄지 */
  autoSpeak: boolean
  /** 문제 하나를 풀 때마다 (바로 저장) */
  onAnswered: (record: AnswerRecord, session: SessionState) => void
  onFinish: (session: SessionState) => void
  onQuit: () => void
  /** 하트가 0이 됐을 때 */
  onHeartsOut: () => void
  /** 레슨일 때 그 레슨 (처음 시작하면 설명 카드부터 보여 줌) */
  lesson?: Lesson
  /** 문제가 들어 있는 레슨 찾기 (📖 설명 다시 보기용) */
  lessonOf: (questionId: string) => Lesson | undefined
}

export default function LessonScreen(props: Props) {
  const { kind, initialSession, coach, hearts, sound, autoSpeak, onAnswered, onFinish, onQuit, onHeartsOut, lesson, lessonOf } = props
  // 이 레슨에서 마지막으로 자동 재생한 대화 (같은 대화의 다음 문제에서는 다시 틀지 않는다)
  const lastTalk = useRef<string | null>(null)
  const firstTimeTalk = (key: string) => {
    if (lastTalk.current === key) return false
    lastTalk.current = key
    return true
  }
  const [session, setSession] = useState(initialSession)
  // 설명 카드: 레슨을 처음 시작할 때(아직 한 문제도 안 풀었을 때) 자동으로 보여 준다
  const [cards, setCards] = useState<{ lesson: Lesson; mode: 'start' | 'peek' } | null>(() =>
    kind === 'lesson' && (lesson?.cards?.length || lesson?.story) && initialSession.answeredCount === 0 ? { lesson, mode: 'start' } : null,
  )
  const usesHearts = kindUsesHearts(kind)
  // 문제가 바뀔 때마다 고른 답을 초기화하기 위해 "몇 번째로 푸는 중인지"를 열쇠로 쓴다
  const turn = session.answeredCount - (session.phase === 'feedback' ? 1 : 0)
  const question = currentQuestion(session)
  const [coachLine, setCoachLine] = useState('')
  const me = useCoach()

  if (!question) return null
  const cardsLesson = lessonOf(question.id)
  // 수준 진단 테스트에서는 설명 카드를 열 수 없다 (실력을 재는 중이니까)
  const canPeek = kind !== 'placement' && Boolean(cardsLesson?.cards?.length || cardsLesson?.story)

  if (cards?.mode === 'start') {
    return cards.lesson.story ? (
      <StoryReader lesson={cards.lesson} mode="start" onDone={() => setCards(null)} onQuit={onQuit} />
    ) : (
      <ConceptCards lesson={cards.lesson} mode="start" onDone={() => setCards(null)} onQuit={onQuit} />
    )
  }

  const check = (answer: UserAnswer) => {
    const next = submitAnswer(session, answer, new Date())
    setCoachLine(pick(next.lastCorrect ? coach.praise : coach.encourage, Math.random))
    playSfx(next.lastCorrect ? 'correct' : 'wrong', sound)
    // 정답 영어 읽어 주기 (효과음과 겹치지 않게 조금 뒤에)
    const said = answerSpeech(question)
    if (autoSpeak && said) window.setTimeout(() => speak(said), sound ? 450 : 0)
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
        <button className="icon-button" onClick={quit} aria-label="그만두기"><Icon name="close" /></button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress(session) * 100)}>
          <div className="progress-fill" style={{ width: `${progress(session) * 100}%` }} />
        </div>
        {canPeek && (
          <button
            className="icon-button peek-button"
            onClick={() => cardsLesson && setCards({ lesson: cardsLesson, mode: 'peek' })}
            aria-label={cardsLesson?.story ? '이야기 다시 읽기' : '설명 카드 다시 보기'}
          ><Icon name="book" /></button>
        )}
        {usesHearts ? (
          <span key={hearts} className={`lesson-hearts ${hearts <= 1 ? 'is-low' : ''}`} aria-label={`하트 ${hearts}개`}>
            <Icon name="heart" /> {hearts}
          </span>
        ) : kind === 'placement' ? (
          <span className="lesson-hearts recovery" aria-label="수준 진단 테스트: 하트가 줄지 않아요">
            진단
          </span>
        ) : kind === 'mock' ? (
          <span className="lesson-hearts recovery" aria-label="미니 모의고사: 하트가 줄지 않아요">
            {session.answeredCount + (session.phase === 'feedback' ? 0 : 1)}/{session.total}
          </span>
        ) : kind === 'recovery' ? (
          <span className="lesson-hearts recovery" aria-label="하트 충전 중">
            <Icon name="heart" /> +{session.records.filter((r) => r.ok).length}
          </span>
        ) : (
          <span key={hearts} className="lesson-hearts recovery" aria-label={`복습 중: 틀려도 하트가 줄지 않아요. 하트 ${hearts}개`}>
            <Icon name="heart" /> {hearts}
          </span>
        )}
      </header>

      <QuestionTurn
        key={`${turn}-${question.id}`}
        question={question}
        firstTimeTalk={firstTimeTalk}
        session={session}
        coachLine={me.say(coachLine)}
        isRetry={session.queue[0].retry > 0}
        onCheck={check}
        onNext={next}
      />

      {cards?.mode === 'peek' && (
        <div className="cards-overlay" role="dialog" aria-label="설명 카드">
          {cards.lesson.story ? (
            <StoryReader lesson={cards.lesson} mode="peek" onDone={() => setCards(null)} onQuit={() => setCards(null)} />
          ) : (
            <ConceptCards lesson={cards.lesson} mode="peek" onDone={() => setCards(null)} onQuit={() => setCards(null)} />
          )}
        </div>
      )}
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
  /** 이 대화를 처음 보여 주는지 (처음일 때만 자동 재생) */
  firstTimeTalk: (key: string) => boolean
}

/** 문제 하나를 푸는 화면 (문제가 바뀌면 새로 만들어져서 고른 답이 초기화된다) */
function QuestionTurn({ question, session, coachLine, isRetry, onCheck, onNext, firstTimeTalk }: TurnProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const bank = useMemo(
    () => (question.type === 'order' ? shuffleWords(question.words, Math.random) : []),
    [question],
  )
  // 보기는 화면에서 순서를 섞어 보여 준다 (정답이 늘 같은 자리에 있지 않게)
  const order = useMemo(
    () => (question.type === 'order' ? [] : shuffleOrder(question.choices.length, Math.random)),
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
            {isRetry && <span className="retry-tag">다시 도전</span>}
            {question.prompt}
          </>
        )}
        {feedback && correct && coachLine}
        {feedback && !correct && (
          <>
            {coachLine}
            <span className="coach-hint">힌트: {question.hint}</span>
          </>
        )}
      </CoachBubble>

      <section className="question">
        {question.type === 'choice' && question.passage && (
          <PassageCard
            key={question.passage.title}
            passage={question.passage}
            reveal={feedback}
            fill={selected !== null ? question.choices[selected] : null}
            answer={question.choices[question.answer]}
          />
        )}
        {question.type === 'choice' && question.talk && <TalkCard key={talkKey(question.talk)} talk={question.talk} reveal={feedback} firstTime={firstTimeTalk} />}
        {question.type === 'choice' && (
          <p className={`question-main ${question.passage || question.talk ? 'is-reading' : ''}`}>
            {question.question}
            {questionSpeech(question) && <SpeakButton text={question.question} className="inline" />}
          </p>
        )}
        {question.type === 'listen' && <ListenBox key={question.id} audio={question.audio} reveal={feedback} />}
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
            order={order}
          />
        )}
      </section>

      <footer className={`action-bar ${feedback ? (correct ? 'is-correct' : 'is-wrong') : ''}`}>
        {feedback && (
          <div className="feedback">
            <p className="feedback-title">
              <span className="feedback-mark" aria-hidden="true">
                <Icon name={correct ? 'check' : 'x'} size={0.8} />
              </span>
              {correct ? '정답이에요' : '아쉬워요'}
            </p>
            {!correct && <p className="feedback-answer">정답: {correctAnswerText(question)}</p>}
            {question.type === 'listen' && (
              <p className="feedback-answer">
                {question.audio} = {question.translation}
              </p>
            )}
            {answerSpeech(question) && (
              <p className="feedback-listen">
                <SpeakButton text={answerSpeech(question)!} />
                <SpeakButton text={answerSpeech(question)!} slow />
                <TappableText text={answerSpeech(question)!} />
              </p>
            )}
            {answerSpeech(question) && !question.id.startsWith('word:') && <p className="feedback-tip">밑줄 친 단어를 누르면 뜻을 보고 단어장에 담을 수 있어요</p>}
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

/**
 * 독해 지문 (이메일, 공지문). 🔊로 전체 듣기.
 * 답을 확인하기 전에는 단어 뜻을 볼 수 없고, 확인한 뒤에는 단어 누르기 + 👀 한국어 뜻 보기.
 */
function PassageCard({ passage, reveal, fill, answer }: { passage: Story; reveal: boolean; fill: string | null; answer: string }) {
  const [showKo, setShowKo] = useState(false)
  // 글 빈칸 채우기 (Part 6): 빈칸에는 고른 보기가, 답을 확인한 뒤에는 정답이 들어간다
  const blankAt = passageBlankLine(passage)
  const lineText = (en: string) => (en.includes(BLANK) ? fillBlank(en, reveal ? answer : '…') : en)
  const whole = passage.lines.map((l) => lineText(l.en)).join(' ')
  return (
    <div className="passage">
      <p className="passage-head">
        <span className="passage-picture" aria-hidden>
          {passage.picture}
        </span>
        <span className="passage-title">{passage.title}</span>
        <SpeakButton text={whole} className="inline" />
      </p>
      {passage.lines.map((line, i) => (
        <p key={i} className={`passage-line ${i === blankAt ? 'has-blank' : ''} ${i === blankAt && reveal ? 'is-filled' : ''}`} lang="en">
          {i === blankAt && !reveal ? (
            line.en.split(BLANK).map((part, k) =>
              k === 0 ? (
                part
              ) : (
                <span key={k}>
                  <span className={`blank ${line.en === BLANK ? 'is-sentence' : ''}`}>{fill ?? '    '}</span>
                  {part}
                </span>
              ),
            )
          ) : reveal ? (
            <TappableText text={lineText(line.en)} />
          ) : (
            line.en
          )}
          {reveal && showKo && (
            <span className="passage-ko" lang="ko">
              {line.ko}
            </span>
          )}
        </p>
      ))}
      {reveal && (
        <button type="button" className="text-button passage-toggle" onClick={() => setShowKo((v) => !v)}>
          {showKo ? '뜻 숨기기' : '한국어 뜻 보기'}
        </button>
      )}
    </div>
  )
}

/** 같은 대화인지 알아보는 이름표 (같은 대화의 문제들 사이에서는 다시 자동으로 틀지 않으려고) */
function talkKey(talk: Talk): string {
  return `${talk.title}|${talk.lines[0]?.en ?? ''}`
}

/**
 * 대화(Part 3)·안내 방송(Part 4) 듣기: 같은 대화의 문제들 동안 처음에 한 번만 자동으로 들려준다.
 * 글자는 답을 확인한 뒤에 보여 준다 (토익처럼 듣고 풀기). 남자/여자는 다른 목소리로.
 */
function TalkCard({ talk, reveal, firstTime }: { talk: Talk; reveal: boolean; firstTime: (key: string) => boolean }) {
  const supported = speechSupported()
  const [showText, setShowText] = useState(!supported)
  const [showKo, setShowKo] = useState(false)
  const key = talkKey(talk)
  useEffect(() => {
    // 같은 대화(key)를 이미 틀었으면 다시 틀지 않는다 (🔊로 언제든 다시 들을 수 있음)
    if (supported && firstTime(key)) speakLines(talk.lines)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, supported])
  const who = (w?: 'M' | 'W') => (w === 'M' ? '남' : w === 'W' ? '여' : null)
  const visible = showText || reveal

  return (
    <div className="passage talk">
      <p className="passage-head">
        <span className="passage-picture" aria-hidden>
          {talk.picture}
        </span>
        <span className="passage-title">{talk.title}</span>
      </p>
      {supported ? (
        <div className="listen-buttons talk-buttons">
          <button type="button" className="listen-main talk-main" onClick={() => speakLines(talk.lines)} aria-label="다시 듣기">
            <Icon name="speaker" />
          </button>
          <button type="button" className="listen-slow" onClick={() => speakLines(talk.lines, { slow: true })} aria-label="천천히 듣기">
            <Icon name="slow" />
          </button>
        </div>
      ) : (
        <p className="listen-note">이 폰에서는 영어 목소리를 찾지 못했어요. 글자를 보고 풀어 주세요.</p>
      )}
      {visible ? (
        talk.lines.map((line, i) => (
          <p key={i} className="passage-line talk-line" lang="en">
            {who(line.who) && <b className="talk-who">{who(line.who)}</b>}
            {reveal ? <TappableText text={line.en} /> : line.en}
            {reveal && showKo && (
              <span className="passage-ko" lang="ko">
                {line.ko}
              </span>
            )}
          </p>
        ))
      ) : (
        <p className="talk-note">
          질문을 먼저 읽고 들으면 답이 잘 들려요.{' '}
          <button type="button" className="text-button listen-peek" onClick={() => setShowText(true)}>
            글자로 보기
          </button>
        </p>
      )}
      {reveal && (
        <button type="button" className="text-button passage-toggle" onClick={() => setShowKo((v) => !v)}>
          {showKo ? '뜻 숨기기' : '한국어 뜻 보기'}
        </button>
      )}
    </div>
  )
}

/** 듣고 고르기: 큰 🔊 버튼 + 🐢 천천히 + 👀 글자로 보기 */
function ListenBox({ audio, reveal }: { audio: string; reveal: boolean }) {
  const supported = speechSupported()
  const [showText, setShowText] = useState(!supported)
  // 문제가 나오면 한 번 자동으로 읽어 준다
  useEffect(() => {
    if (supported) speak(audio)
  }, [audio, supported])

  return (
    <div className="listen-box">
      {supported ? (
        <div className="listen-buttons">
          <button type="button" className="listen-main" onClick={() => speak(audio)} aria-label="다시 듣기">
            <Icon name="speaker" />
          </button>
          <button type="button" className="listen-slow" onClick={() => speak(audio, { slow: true })} aria-label="천천히 듣기">
            <Icon name="slow" />
          </button>
        </div>
      ) : (
        <p className="listen-note">이 폰에서는 영어 목소리를 찾지 못했어요. 글자를 보고 풀어 주세요.</p>
      )}
      {showText || reveal ? (
        <p className="listen-text" lang="en">
          {audio}
        </p>
      ) : (
        <button type="button" className="text-button listen-peek" onClick={() => setShowText(true)}>
          글자로 보기
        </button>
      )}
    </div>
  )
}
