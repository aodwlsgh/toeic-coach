import { DALKONG_BODY, DALKONG_FACES, type Mood } from './dalkong-art'

type Props = { size?: number; mood?: Mood; className?: string }

/** 코치 캐릭터 "달콩이" – 조개를 꼭 쥔 통통한 아기 수달 (오리지널 그림) */
export default function Dalkong({ size = 160, mood = 'normal', className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="코치 달콩이"
      dangerouslySetInnerHTML={{ __html: DALKONG_BODY + DALKONG_FACES[mood] }}
    />
  )
}
