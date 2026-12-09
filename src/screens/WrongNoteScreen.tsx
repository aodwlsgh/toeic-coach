import Dalkong from '../components/Dalkong'
import type { Question } from '../content/types'
import { wrongNotes } from '../game/stats'
import type { SaveData } from '../storage/save'

type Props = { save: SaveData; findQuestion: (id: string) => Question | undefined }

/** 오답 노트: 틀렸던 문제와 정답, 설명 */
export default function WrongNoteScreen({ save, findQuestion }: Props) {
  const notes = wrongNotes(save.history).filter((n) => findQuestion(n.q))
  const left = notes.filter((n) => !n.fixed).length
  return (
    <>
      <div className="page-head">
        <h1>📒 오답노트</h1>
        <p>{notes.length === 0 ? '아직 틀린 문제가 없어요' : `틀렸던 문제 ${notes.length}개 · 아직 못 맞힌 문제 ${left}개`}</p>
      </div>
      {notes.length === 0 && (
        <div className="empty">
          <Dalkong size={110} mood="happy" />
          <p>틀린 문제가 생기면 여기에 모아 둘게요. 틀려도 괜찮아요, 여기서 다시 보면 돼요!</p>
        </div>
      )}
      <ul className="note-list">
        {notes.map((n) => {
          const q = findQuestion(n.q)!
          return (
            <li key={n.q} className="note">
              <div className="note-tags">
                <span className={n.fixed ? 'tag tag-ok' : 'tag tag-bad'}>{n.fixed ? '✅ 다시 맞혔어요' : '🔁 다시 도전!'}</span>
                <span className="tag">틀린 횟수 {n.wrong}번</span>
              </div>
              <NoteBody q={q} />
              <p className="note-explain">💡 {q.explanation}</p>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function NoteBody({ q }: { q: Question }) {
  switch (q.type) {
    case 'choice':
      return (
        <p className="note-main">
          <b>{q.question}</b> → <span className="note-answer">{q.choices[q.answer]}</span>
        </p>
      )
    case 'blank': {
      const [before, after] = q.sentence.split('___')
      return (
        <>
          <p className="note-main">
            {before}
            <span className="note-answer">{q.choices[q.answer]}</span>
            {after}
          </p>
          <p className="note-trans">{q.translation}</p>
        </>
      )
    }
    case 'order':
      return (
        <>
          <p className="note-main">
            <span className="note-answer">
              {q.words.join(' ')}
              {q.ending}
            </span>
          </p>
          <p className="note-trans">{q.translation}</p>
        </>
      )
  }
}
