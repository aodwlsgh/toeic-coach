import Dalkong from '../components/Dalkong'

type Props = {
  correct: number
  total: number
  message: string
  onRetry: () => void
  onHome: () => void
}

export default function ResultScreen({ correct, total, message, onRetry, onHome }: Props) {
  return (
    <main className="screen result">
      <div className="bubble">{message}</div>
      <Dalkong size={140} mood="happy" className="mascot" />
      <h1 className="title">레슨 완료! 🎉</h1>
      <p className="score">
        처음에 맞힌 문제 <strong>{correct}</strong> / {total}
      </p>
      <p className="shells" aria-label={`조개 ${correct}개`}>
        {'🐚'.repeat(correct)}
        <span className="shell-empty">{'🐚'.repeat(total - correct)}</span>
      </p>
      <button className="big-button" onClick={onHome}>
        처음으로
      </button>
      <button className="text-button" onClick={onRetry}>
        한 번 더 풀기
      </button>
    </main>
  )
}
