// 달콩이 꾸미기 아이템 그림 (오리지널). Dalkong 그림과 같은 viewBox(0 0 200 200) 위에 겹쳐 그린다.
// bg: 몸보다 먼저(뒤에), hat·glasses: 몸과 얼굴 다음에(앞에) 그린다.

const heart = (x: number, y: number) =>
  `<path transform="translate(${x} ${y}) scale(1.45)" d="M0 7 C-15 -3 -11 -16 0 -8 C11 -16 15 -3 0 7 Z" fill="#FF7AA8" fill-opacity="0.8" stroke="#D63C6E" stroke-width="2"/>`

const flower = (x: number, y: number) =>
  [0, 72, 144, 216, 288]
    .map((a) => {
      const r = (a * Math.PI) / 180
      return `<circle cx="${(x + Math.cos(r) * 8).toFixed(1)}" cy="${(y + Math.sin(r) * 8).toFixed(1)}" r="7" fill="#FFE07A" stroke="#F2B705" stroke-width="2"/>`
    })
    .join('') + `<circle cx="${x}" cy="${y}" r="5" fill="#F28C28"/>`

export const ITEM_ART: Record<string, string> = {
  'hat-flower': flower(62, 54),
  'hat-ribbon': `<g transform="translate(140 50) rotate(18)">
    <path d="M0 0 L-20 -13 L-20 13 Z" fill="#FF8FB4" stroke="#E0527F" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M0 0 L20 -13 L20 13 Z" fill="#FF8FB4" stroke="#E0527F" stroke-width="2.5" stroke-linejoin="round"/>
    <circle r="6" fill="#E0527F"/></g>`,
  'hat-cap': `<path d="M50 66 Q52 22 100 20 Q148 22 150 66 Z" fill="#4A90E2" stroke="#2F6DB5" stroke-width="3" stroke-linejoin="round"/>
    <path d="M120 62 Q160 56 180 68 Q162 76 120 71 Z" fill="#2F6DB5"/>
    <path d="M100 22 L100 64" stroke="#2F6DB5" stroke-width="2"/>
    <circle cx="100" cy="21" r="5" fill="#2F6DB5"/>`,
  'hat-grad': `<path d="M64 40 L64 58 Q100 72 136 58 L136 40 Z" fill="#3A3A4D"/>
    <path d="M100 8 L170 32 L100 56 L30 32 Z" fill="#2B2B3A" stroke="#1C1C28" stroke-width="2" stroke-linejoin="round"/>
    <path d="M100 32 L152 40 L152 64" stroke="#FFC83D" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="152" cy="67" r="5" fill="#FFC83D"/>
    <circle cx="100" cy="32" r="4" fill="#FFC83D"/>`,
  'hat-crown': `<path d="M62 54 L66 18 L84 38 L100 10 L116 38 L134 18 L138 54 Z" fill="#FFD84D" stroke="#E0AD00" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="100" cy="42" r="5" fill="#E8616F"/><circle cx="79" cy="46" r="4" fill="#4A90E2"/><circle cx="121" cy="46" r="4" fill="#4A90E2"/>`,
  'glasses-round': `<g fill="#FFFFFF" fill-opacity="0.18" stroke="#3B2618" stroke-width="3.5">
    <circle cx="78" cy="100" r="15"/><circle cx="122" cy="100" r="15"/></g>
    <path d="M93 99 Q100 93 107 99 M63 97 L48 92 M137 97 L152 92" stroke="#3B2618" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  'glasses-heart': `${heart(78, 102)}${heart(122, 102)}
    <path d="M92 98 Q100 93 108 98" stroke="#D63C6E" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  'glasses-sun': `<path d="M58 90 H96 V102 Q96 114 84 114 H70 Q58 114 58 102 Z" fill="#26313F"/>
    <path d="M104 90 H142 V102 Q142 114 130 114 H116 Q104 114 104 102 Z" fill="#26313F"/>
    <path d="M96 94 H104 M58 92 L46 88 M142 92 L154 88" stroke="#26313F" stroke-width="4" stroke-linecap="round"/>
    <path d="M64 96 L72 96 M110 96 L118 96" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`,
  'bg-sea': `<circle cx="100" cy="100" r="100" fill="#CDEEFF"/>
    <path d="M13.4 150 Q32 140 50 150 T100 150 T150 150 Q168 142 186.6 150 A100 100 0 0 1 13.4 150 Z" fill="#8FD0F5"/>
    <path d="M30.6 172 Q48 162 66 172 T100 172 T134 172 Q152 164 169.4 172 A100 100 0 0 1 30.6 172 Z" fill="#5FB4E8"/>`,
  'bg-sunset': `<circle cx="100" cy="100" r="100" fill="#FFE0BF"/>
    <circle cx="162" cy="58" r="22" fill="#FF9F6B"/>
    <path d="M13.4 150 H186.6 A100 100 0 0 1 13.4 150 Z" fill="#FFB89A"/>`,
  'bg-sakura': `<circle cx="100" cy="100" r="100" fill="#FFE8F0"/>
    <g fill="#FF9EC0"><ellipse cx="30" cy="40" rx="6" ry="4" transform="rotate(30 30 40)"/><ellipse cx="170" cy="36" rx="6" ry="4" transform="rotate(-20 170 36)"/>
    <ellipse cx="20" cy="120" rx="5" ry="3.5"/><ellipse cx="182" cy="130" rx="6" ry="4" transform="rotate(40 182 130)"/><ellipse cx="160" cy="180" rx="5" ry="3.5"/></g>`,
  'bg-night': `<circle cx="100" cy="100" r="100" fill="#2A3766"/>
    <g fill="#FFF2A8"><circle cx="30" cy="50" r="2.5"/><circle cx="168" cy="40" r="3"/><circle cx="20" cy="130" r="2"/><circle cx="180" cy="120" r="2.5"/><circle cx="60" cy="20" r="2"/><circle cx="145" cy="175" r="2"/></g>
    <path d="M160 70 A18 18 0 1 1 150 40 A14 14 0 1 0 160 70 Z" fill="#FFE27A"/>`,
}
