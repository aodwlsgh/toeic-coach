import { useEffect, useState } from 'react'
import Icon from './Icon'
import { inLeague, withMyXp, type LeagueRow } from '../game/league'
import type { SaveData } from '../storage/save'

type Props = {
  save: SaveData
  /** 내 아이디 (로그인 안 했으면 null) */
  loginId: string | null
  /** 창고에서 순위표 받아 오기 */
  load: () => Promise<LeagueRow[]>
  /** 바뀌면 순위표를 다시 받아 온다 (동기화가 끝난 시각 등) */
  refreshKey?: string | null
  onOpenSettings: () => void
}

const SHOW = 5

/** 홈 탭: 친구 랭킹 (아이디와 지금까지 모은 경험치만) */
export default function LeagueCard({ save, loginId, load, refreshKey, onOpenSettings }: Props) {
  const joined = inLeague(save)
  const [rows, setRows] = useState<LeagueRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [all, setAll] = useState(false)

  useEffect(() => {
    if (!loginId || !joined) return
    let alive = true
    load()
      .then((r) => {
        if (!alive) return
        setRows(r)
        setFailed(false)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [loginId, joined, load, refreshKey])

  const myXp = save.xp
  const head = (
    <div className="league-head">
      <h2>
        <Icon name="trophy" /> 친구 랭킹
      </h2>
      <span className="league-left">누적 경험치</span>
    </div>
  )

  if (!loginId) return null
  if (!joined) {
    return (
      <section className="league-card is-off" aria-label="친구 랭킹">
        {head}
        <p className="league-note">랭킹에서 빠져 있어요. 지금까지 내 경험치는 {myXp} XP예요.</p>
        <button className="league-more" onClick={onOpenSettings}>
          마이 탭에서 다시 켜기 <Icon name="chevron" size={0.85} />
        </button>
      </section>
    )
  }

  const list = rows ? withMyXp(rows, loginId, myXp) : null
  const myRank = list ? list.findIndex((r) => r.me) + 1 : 0
  const shown = list ? (all ? list : list.slice(0, SHOW)) : []
  const meHidden = list !== null && !all && myRank > SHOW
  return (
    <section className="league-card" aria-label="친구 랭킹">
      {head}
      {list === null ? (
        <p className="league-note">{failed ? `인터넷이 연결되면 순위를 볼 수 있어요. 지금까지 내 경험치는 ${myXp} XP예요.` : '순위를 받아 오는 중이에요.'}</p>
      ) : (
        <>
          <p className="league-summary">
            {list.length === 1 ? '아직 혼자예요. 친구에게 앱을 알려 주세요!' : `${list.length}명 중 ${myRank}등`}
          </p>
          <ol className="league-list">
            {shown.map((r, i) => (
              <LeagueItem key={r.loginId} row={r} rank={i + 1} />
            ))}
            {meHidden && (
              <>
                <li className="league-gap" aria-hidden="true">
                  ⋯
                </li>
                <LeagueItem row={list[myRank - 1]} rank={myRank} />
              </>
            )}
          </ol>
          {list.length > SHOW && (
            <button className="league-more" onClick={() => setAll(!all)}>
              {all ? '접기' : `전체 ${list.length}명 보기`}
            </button>
          )}
        </>
      )}
      <p className="league-foot">지금까지 모은 경험치로 순위를 매겨요. 월요일에도 0으로 돌아가지 않아요.</p>
    </section>
  )
}

function LeagueItem({ row, rank }: { row: LeagueRow; rank: number }) {
  return (
    <li className={`league-row ${row.me ? 'is-me' : ''} ${rank <= 3 ? `is-top${rank}` : ''}`}>
      <span className="league-rank">{rank}</span>
      <span className="league-id">
        {row.loginId}
        {row.me && <small> (나)</small>}
      </span>
      <span className="league-xp">{row.xp} XP</span>
    </li>
  )
}
