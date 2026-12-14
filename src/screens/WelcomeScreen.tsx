import Dalkong from '../components/Dalkong'
import { LoginForm } from '../components/AccountPanel'
import type { SyncApi } from '../sync/useSync'

/** 앱을 처음 열 때: 아이디 만들기 / 로그인 / 로그인 없이 시작 */
export default function WelcomeScreen({ sync, onSkip }: { sync: SyncApi; onSkip: () => void }) {
  // onSkip: 로그인에 성공해도, 로그인 없이 시작해도 첫 화면을 닫는다
  return (
    <main className="screen welcome-screen">
      <div className="welcome-hero">
        <Dalkong size={150} pose="front" mood="happy" />
        <h1>달콩이 토익 코치</h1>
        <p>하루 10분, 달콩이랑 토익 600까지 가요!</p>
      </div>
      <section className="setting-card welcome-card" aria-label="아이디로 시작하기">
        <h2>아이디로 시작하기</h2>
        <p className="small-note">아이디가 있으면 폰을 바꿔도 기록이 이어지고, 공부 알림도 받을 수 있어요.</p>
        <LoginForm sync={sync} initialMode="signup" onDone={onSkip} />
      </section>
      <div className="welcome-skip">
        <button className="text-button" onClick={onSkip}>
          로그인 없이 시작하기
        </button>
        <p className="small-note">나중에 마이 탭의 "기기 연결"에서 언제든 연결할 수 있어요.</p>
      </div>
    </main>
  )
}
