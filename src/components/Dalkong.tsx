type Props = { size?: number; className?: string }

/** 코치 캐릭터 "달콩이" – 조개를 꼭 쥔 통통한 아기 수달 (오리지널 그림) */
export default function Dalkong({ size = 160, className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="코치 달콩이"
    >
      {/* 귀 */}
      <circle cx="44" cy="74" r="11" fill="#8A5A3B" />
      <circle cx="156" cy="74" r="11" fill="#8A5A3B" />
      <circle cx="44" cy="74" r="5" fill="#D9A47E" />
      <circle cx="156" cy="74" r="5" fill="#D9A47E" />
      {/* 몸 + 얼굴 */}
      <ellipse cx="100" cy="112" rx="72" ry="70" fill="#A86F48" />
      {/* 얼굴 밝은 부분 */}
      <ellipse cx="100" cy="112" rx="50" ry="42" fill="#F3D9BF" />
      {/* 눈 */}
      <circle cx="78" cy="100" r="8" fill="#3B2618" />
      <circle cx="122" cy="100" r="8" fill="#3B2618" />
      <circle cx="81" cy="97" r="3" fill="#FFFFFF" />
      <circle cx="125" cy="97" r="3" fill="#FFFFFF" />
      {/* 볼터치 */}
      <ellipse cx="66" cy="120" rx="9" ry="6" fill="#FF9A8B" opacity="0.7" />
      <ellipse cx="134" cy="120" rx="9" ry="6" fill="#FF9A8B" opacity="0.7" />
      {/* 코 + 입 */}
      <ellipse cx="100" cy="114" rx="9" ry="6" fill="#3B2618" />
      <path d="M92 124 Q100 132 108 124" stroke="#3B2618" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* 수염 */}
      <path d="M60 112 L40 108 M60 118 L40 120 M140 112 L160 108 M140 118 L160 120" stroke="#8A5A3B" strokeWidth="2" strokeLinecap="round" />
      {/* 조개 */}
      <path d="M78 176 Q100 140 122 176 Z" fill="#FFC9D6" stroke="#F28AA5" strokeWidth="3" strokeLinejoin="round" />
      <path d="M100 150 L100 174 M90 156 L94 174 M110 156 L106 174" stroke="#F28AA5" strokeWidth="2" strokeLinecap="round" />
      {/* 앞발 */}
      <ellipse cx="74" cy="168" rx="12" ry="9" fill="#8A5A3B" />
      <ellipse cx="126" cy="168" rx="12" ry="9" fill="#8A5A3B" />
    </svg>
  )
}
