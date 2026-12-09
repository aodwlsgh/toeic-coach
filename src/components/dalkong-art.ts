// 코치 캐릭터 "달콩이"(조개를 꼭 쥔 아기 수달) 그림. 오리지널 캐릭터.
// 앱 화면(Dalkong.tsx)과 아이콘 만들기 스크립트(scripts/make-icons.ts)가 같이 쓴다.
// viewBox: 0 0 200 200

export type Mood = 'normal' | 'happy' | 'sad'

/** 얼굴 표정을 뺀 몸 전체 */
export const DALKONG_BODY = `
  <circle cx="44" cy="74" r="11" fill="#8A5A3B"/>
  <circle cx="156" cy="74" r="11" fill="#8A5A3B"/>
  <circle cx="44" cy="74" r="5" fill="#D9A47E"/>
  <circle cx="156" cy="74" r="5" fill="#D9A47E"/>
  <ellipse cx="100" cy="112" rx="72" ry="70" fill="#A86F48"/>
  <ellipse cx="100" cy="112" rx="50" ry="42" fill="#F3D9BF"/>
  <ellipse cx="66" cy="120" rx="9" ry="6" fill="#FF9A8B" opacity="0.7"/>
  <ellipse cx="134" cy="120" rx="9" ry="6" fill="#FF9A8B" opacity="0.7"/>
  <ellipse cx="100" cy="114" rx="9" ry="6" fill="#3B2618"/>
  <path d="M60 112 L40 108 M60 118 L40 120 M140 112 L160 108 M140 118 L160 120" stroke="#8A5A3B" stroke-width="2" stroke-linecap="round"/>
  <path d="M78 176 Q100 140 122 176 Z" fill="#FFC9D6" stroke="#F28AA5" stroke-width="3" stroke-linejoin="round"/>
  <path d="M100 150 L100 174 M90 156 L94 174 M110 156 L106 174" stroke="#F28AA5" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="74" cy="168" rx="12" ry="9" fill="#8A5A3B"/>
  <ellipse cx="126" cy="168" rx="12" ry="9" fill="#8A5A3B"/>
`

/** 표정별 눈과 입 */
export const DALKONG_FACES: Record<Mood, string> = {
  normal: `
    <circle cx="78" cy="100" r="8" fill="#3B2618"/>
    <circle cx="122" cy="100" r="8" fill="#3B2618"/>
    <circle cx="81" cy="97" r="3" fill="#FFFFFF"/>
    <circle cx="125" cy="97" r="3" fill="#FFFFFF"/>
    <path d="M92 124 Q100 132 108 124" stroke="#3B2618" stroke-width="3" fill="none" stroke-linecap="round"/>
  `,
  happy: `
    <path d="M70 102 Q78 90 86 102" stroke="#3B2618" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M114 102 Q122 90 130 102" stroke="#3B2618" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M90 123 Q100 138 110 123 Z" fill="#E8616F" stroke="#3B2618" stroke-width="3" stroke-linejoin="round"/>
  `,
  sad: `
    <circle cx="78" cy="102" r="7" fill="#3B2618"/>
    <circle cx="122" cy="102" r="7" fill="#3B2618"/>
    <circle cx="80" cy="99" r="2.5" fill="#FFFFFF"/>
    <circle cx="124" cy="99" r="2.5" fill="#FFFFFF"/>
    <path d="M68 92 L84 86 M132 92 L116 86" stroke="#3B2618" stroke-width="3" stroke-linecap="round"/>
    <path d="M93 130 Q100 124 107 130" stroke="#3B2618" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M150 80 Q146 90 150 94 Q154 90 150 80 Z" fill="#8FD3FF"/>
  `,
}
