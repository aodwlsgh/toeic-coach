import type { CSSProperties } from 'react'
import type { Look } from '../game/shop'
import { CHARACTERS, type Character } from '../game/character'
import { useCoach, useDalkongLook } from './dalkong-look'
import { accessoryArt, dogBowArt, otterArt, skyArt, type Mood, type Pose, type SkyName } from './sky3d-art'

type Props = {
  size?: number
  mood?: Mood
  /** 몸 방향·시선 (front 정면 / point 오른쪽 가리키기 / shop 뽐내기 / cheer 만세 / read 책 읽기) */
  pose?: Pose
  className?: string
  /** 배경 아이템도 그릴지 (홈·상점·마이 큰 그림만) */
  withBg?: boolean
  /** 지금 입은 모습 대신 이 모습으로 그리기 (상점 미리보기) */
  look?: Look
  /** 지금 고른 코치 대신 이 캐릭터로 그리기 (마이 탭 고르기 미리보기) */
  character?: Character
  style?: CSSProperties
}

function Layer({ name, className }: { name: SkyName; className?: string }) {
  return <img className={className} src={skyArt(name).src} alt="" aria-hidden="true" draggable={false} decoding="async" />
}

/**
 * 코치 캐릭터 – "달콩이"(조개를 꼭 쥔 통통한 아기 수달, tools/sky3d/otter.js) 또는
 * "쮸리"(빨간 리본을 단 스탠다드 푸들, tools/sky3d/dog.js). 둘 다 3D로 만든 오리지널 그림.
 * 배경 → 몸(표정) → 목(쮸리는 목 아이템이 없으면 빨간 리본) → 안경 → 모자 순서로 같은 자리에 겹쳐 그린다.
 */
export default function Dalkong({ size = 160, mood = 'normal', pose = 'front', className = '', withBg = false, look, character, style }: Props) {
  const worn = useDalkongLook()
  const coach = useCoach()
  const who = character ?? coach.id
  const l = look ?? worn
  const bg = withBg ? accessoryArt(l.bg) : undefined
  const neck = accessoryArt(l.neck, pose, who) ?? (who === 'dog' ? dogBowArt(pose) : undefined)
  const glasses = accessoryArt(l.glasses, pose, who)
  const hat = accessoryArt(l.hat, pose, who)
  return (
    <span className={`dalkong3d ${bg ? 'has-bg' : ''} ${className}`} style={{ width: size, height: size, ...style }} role="img" aria-label={`코치 ${CHARACTERS[who].name}`}>
      {bg && <Layer name={bg} className="dk-bg" />}
      <Layer name={otterArt(pose, mood, who)} />
      {neck && <Layer name={neck} />}
      {glasses && <Layer name={glasses} />}
      {hat && <Layer name={hat} />}
    </span>
  )
}
