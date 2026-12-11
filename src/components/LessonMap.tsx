import { useEffect, useRef } from 'react'
import type { Curriculum, Lesson } from '../content/types'
import { starsFor } from '../game/stars'
import type { SaveData } from '../storage/save'
import { Castle, Cloud, Island } from './sky-art'

type Stage = Curriculum['stages'][number]

type Props = {
  stage: Stage
  lessons: Lesson[]
  save: SaveData
  unlocked: Set<string>
  /** 진단 테스트로 건너뛸 수 있게 된 레슨 */
  placed: Set<string>
  /** 지금 할 차례인 레슨 (숨 쉬듯 움직이는 섬) */
  currentId: string | null
  onStartLesson: (lesson: Lesson) => void
  /** 끝낸 레슨의 설명 카드만 다시 보기 */
  onOpenCards: (lesson: Lesson) => void
}

/** 한 줄(층)의 높이. 섬은 왼쪽·오른쪽을 번갈아 가며 놓여서 위아래가 살짝 겹친다 */
const ROW = 182
/** 섬 가운데의 가로 위치 (%) — 지그재그 */
const XS = [30, 70, 34, 66]
/** 맨 위(선물 상자) 줄과 맨 아래(START) 여백 */
const TOP = 150
const BOTTOM = 150

function Stars({ n }: { n: number }) {
  return (
    <span className="sky-stars" aria-label={`별 ${n}개`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'is-on' : ''}>
          ★
        </span>
      ))}
    </span>
  )
}

/** 학습 지도: 한 단계를 하늘 섬 길로 보여 준다. 아래 START에서 위 선물 상자·성까지 올라간다 */
export default function LessonMap({ stage, lessons, save, unlocked, placed, currentId, onStartLesson, onOpenCards }: Props) {
  const ref = useRef<HTMLElement>(null)

  // 섬 목록 (아래 → 위 순서): 유닛 순서대로 레슨
  const items = stage.units.flatMap((unit, u) =>
    unit.lessons.flatMap((id, k) => {
      const lesson = lessons.find((l) => l.id === id)
      return lesson ? [{ lesson, unitIndex: u, unitTitle: unit.title, unitStart: k === 0 }] : []
    }),
  )
  const n = items.length
  const height = TOP + n * ROW + BOTTOM
  // i번째 섬(아래에서부터 0)의 가운데 좌표: x는 %, y는 위에서부터 px
  const xOf = (i: number) => XS[i % XS.length]
  const yOf = (i: number) => TOP + (n - 1 - i) * ROW + 40
  const gotGift = (save.stageRewards ?? []).includes(stage.id)
  const allDone = items.every((it) => save.lessons[it.lesson.id])

  // 처음 열 때: 지금 할 레슨으로 화면을 옮긴다 (없으면 다 끝낸 경우 맨 위, 잠긴 단계면 맨 아래)
  useEffect(() => {
    // 화면이 바뀌면 앱이 맨 위로 올리므로, 그다음 순간에 옮긴다
    const frame = requestAnimationFrame(() => {
      const root = ref.current
      if (!root) return
      const target =
        root.querySelector('.map-node.is-current') ??
        (allDone ? root.querySelector('.sky-goal') : root.querySelector('.sky-start'))
      target?.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
    // 단계가 바뀔 때만
  }, [stage.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // 섬과 섬을 잇는 길 (아래 섬 → 위 섬). 끝낸 레슨에서 나가는 길은 반짝이는 금색
  const paths = items.slice(0, -1).map((it, i) => {
    const x1 = xOf(i) * 10
    const y1 = yOf(i)
    const x2 = xOf(i + 1) * 10
    const y2 = yOf(i + 1)
    const my = (y1 + y2) / 2
    return { d: `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`, done: Boolean(save.lessons[it.lesson.id]) }
  })
  if (n > 0) {
    const i = n - 1
    paths.push({ d: `M${xOf(i) * 10} ${yOf(i)} C${xOf(i) * 10} ${TOP - 20} 500 ${TOP} 500 ${TOP - 40}`, done: allDone })
  }

  return (
    <section ref={ref} className="sky-map" aria-label={`${stage.title} 학습 지도`} style={{ height }}>
      {/* 배경: 구름, 멀리 있는 섬, 폭포 */}
      <Cloud className="c1" />
      <Cloud className="c2" />
      <Cloud className="c3" />
      <div className="sky-far f1">
        <Island variant={2} />
        <span className="sky-fall" />
      </div>
      <div className="sky-far f2">
        <Island variant={1} />
      </div>

      <svg className="sky-paths" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {paths.map((p, i) => (
          <g key={i} className={p.done ? 'is-done' : ''}>
            <path className="sky-path-glow" d={p.d} />
            <path className="sky-path" d={p.d} />
          </g>
        ))}
      </svg>

      {/* 맨 위: 성 + 단계 선물 상자 */}
      <div className="sky-goal">
        <Castle />
        <div className={`sky-chest ${gotGift ? 'is-open' : ''}`}>
          <span className="sky-chest-ribbon">{gotGift ? '🎉 받았어요!' : '⭐ 최종 목표!'}</span>
          <span className="sky-chest-icon" aria-hidden="true">
            {gotGift ? '🏅' : '🎁'}
          </span>
          <span className="sky-chest-text">
            <b>{stage.title} 완료 선물</b>
            ⭐+200 · 🐚+50 · 🧊+1
          </span>
        </div>
      </div>

      {items.map(({ lesson, unitIndex, unitTitle, unitStart }, i) => {
        const id = lesson.id
        const done = Boolean(save.lessons[id])
        const open = unlocked.has(id)
        const bm = save.bookmarks[`lesson:${id}`]
        const skippable = !done && placed.has(id) && id !== currentId
        const current = id === currentId
        const state = done ? 'is-done' : !open ? 'is-locked' : skippable ? 'is-open' : current ? 'is-current' : 'is-open'
        const x = xOf(i)
        const left = x < 50
        const total = bm ? bm.answeredCount + bm.queue.length : 0
        return (
          <div
            key={id}
            className={`map-node-wrap sky-node ${state} ${left ? 'on-left' : 'on-right'}`}
            style={{ left: `${x}%`, top: yOf(i) - 40 }}
          >
            {current && <span className="sky-go">지금 바로 도전!</span>}
            {i === 0 && <span className="sky-start">START</span>}
            <Island variant={i} className={state} />
            <button
              className={`map-node ${state}`}
              disabled={!open}
              onClick={() => onStartLesson(lesson)}
              aria-label={`${lesson.title} ${done ? '완료' : open ? '시작하기' : '잠김'}`}
            >
              <span aria-hidden="true">{done ? '✔' : !open ? '🔒' : lesson.story ? '📖' : '▶'}</span>
            </button>
            <div className="sky-card">
              {unitStart && (
                <span className="sky-unit">
                  유닛 {unitIndex + 1} · {unitTitle}
                </span>
              )}
              <span className="sky-step">STEP {String(i + 1).padStart(2, '0')}</span>
              <span className="map-node-label">{lesson.title}</span>
              {done && <Stars n={starsFor(save.lessons[id])} />}
              {skippable && <span className="map-node-skip">✅ 건너뛰기 가능</span>}
              {!open && <span className="sky-locked">🔒 앞 레슨을 끝내면 열려요</span>}
              {bm && (
                <span className="map-node-resume">
                  <span className="sky-bar">
                    <span style={{ width: `${total ? (bm.answeredCount / total) * 100 : 0}%` }} />
                  </span>
                  🔖 이어서 {bm.answeredCount}/{total}
                </span>
              )}
              {done && ((lesson.cards && lesson.cards.length > 0) || lesson.story) && (
                <button className="map-node-cards" onClick={() => onOpenCards(lesson)}>
                  {lesson.story ? '📖 다시 읽기' : '📖 카드 보기'}
                </button>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
