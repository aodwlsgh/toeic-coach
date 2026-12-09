import Dalkong from '../components/Dalkong'
import type { Tab } from '../components/TabBar'
import { wrongNotes } from '../game/stats'
import type { SaveData } from '../storage/save'

/** 리뷰 테스트: 다음 단계(복습 시스템)에서 열린다 */
export default function ReviewScreen({ save, onGo }: { save: SaveData; onGo: (tab: Tab) => void }) {
  const waiting = wrongNotes(save.history).filter((n) => !n.fixed).length
  return (
    <>
      <div className="page-head">
        <h1>🎯 리뷰 테스트</h1>
        <p>약한 부분만 골라서 다시 푸는 시험이에요</p>
      </div>
      <div className="empty">
        <Dalkong size={120} mood="normal" />
        <p>
          <b>곧 열려요!</b>
          <br />
          틀린 문제를 1일 → 3일 → 7일 → 14일 → 30일 뒤에 다시 내 줘서, 오래 기억하게 도와줄 거예요.
        </p>
        <p className="small-note">지금 복습을 기다리는 문제: {waiting}개</p>
        <button className="big-button" onClick={() => onGo('wrong')}>
          오답노트 먼저 보기
        </button>
      </div>
    </>
  )
}
