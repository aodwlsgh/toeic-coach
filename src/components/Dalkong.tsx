import type { Look } from '../game/shop'
import { DALKONG_BODY, DALKONG_FACES, type Mood } from './dalkong-art'
import { ITEM_ART } from './dalkong-items'
import { useDalkongLook } from './dalkong-look'

type Props = {
  size?: number
  mood?: Mood
  className?: string
  /** 배경 아이템도 그릴지 (홈·상점·마이 큰 그림만) */
  withBg?: boolean
  /** 지금 입은 모습 대신 이 모습으로 그리기 (상점 미리보기) */
  look?: Look
}

/** 코치 캐릭터 "달콩이" – 조개를 꼭 쥔 통통한 아기 수달 (오리지널 그림) + 꾸미기 아이템 */
export default function Dalkong({ size = 160, mood = 'normal', className, withBg = false, look }: Props) {
  const worn = useDalkongLook()
  const l = look ?? worn
  const art = (id?: string) => (id ? (ITEM_ART[id] ?? '') : '')
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="코치 달콩이"
      dangerouslySetInnerHTML={{
        __html: (withBg ? art(l.bg) : '') + DALKONG_BODY + DALKONG_FACES[mood] + art(l.glasses) + art(l.hat),
      }}
    />
  )
}
