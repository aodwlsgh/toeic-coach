import { useState } from 'react'
import Dalkong from './components/Dalkong'
import './App.css'

const CHEERS = [
  '좋아요! 오늘도 한 걸음 💪',
  '조개 하나 획득! 🐚',
  '천천히 해도 괜찮아요 😊',
  '우리 꼭 같이 해내요! ✨',
]

/** iPhone 홈 화면 아이콘으로 열렸는지 확인 */
function isInstalled(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

export default function App() {
  const [cheer, setCheer] = useState(0)
  const installed = isInstalled()

  return (
    <main className="screen">
      <div className="bubble" aria-live="polite">
        {cheer === 0 ? '안녕하세요! 저는 코치 달콩이예요.' : CHEERS[(cheer - 1) % CHEERS.length]}
      </div>
      <Dalkong size={200} className="mascot" />
      <h1 className="title">Hello! 👋</h1>
      <p className="subtitle">왕초보 토익 코치 앱이 폰에 왔어요</p>

      <button className="big-button" onClick={() => setCheer((n) => n + 1)}>
        달콩이 쓰다듬기
      </button>

      <p className={installed ? 'status ok' : 'status'}>
        {installed
          ? '✅ 홈 화면 앱으로 실행 중이에요!'
          : '📌 홈 화면에 추가하면 앱처럼 쓸 수 있어요'}
      </p>
    </main>
  )
}
