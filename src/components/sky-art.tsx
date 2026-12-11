// 학습 지도(하늘 섬) 그림들. 모두 직접 그린 오리지널 그림 (SVG = 코드로 그리는 그림).

/** 하늘에 떠 있는 풀섬. variant(0~3)마다 나무·꽃 위치가 조금씩 다르다 */
export function Island({ variant = 0, className = '' }: { variant?: number; className?: string }) {
  const v = variant % 4
  return (
    <svg className={`island ${className}`} viewBox="0 0 160 112" aria-hidden="true">
      {/* 흙 덩어리: 아래로 갈수록 좁아지는 계단 모양 */}
      <rect x="12" y="34" width="136" height="24" rx="6" fill="#c48a57" />
      <rect x="28" y="54" width="104" height="20" rx="6" fill="#b07745" />
      <rect x="46" y="70" width="68" height="17" rx="6" fill="#98633a" />
      <rect x="62" y="84" width="36" height="15" rx="6" fill="#82522f" />
      <rect x="74" y="96" width="14" height="12" rx="5" fill="#6f4427" />
      {/* 흙 무늬 (밝은 네모들) */}
      <rect x="24" y="42" width="12" height="9" rx="2" fill="#d49b66" opacity="0.8" />
      <rect x="96" y="46" width="14" height="8" rx="2" fill="#d49b66" opacity="0.7" />
      <rect x="60" y="60" width="11" height="8" rx="2" fill="#c28650" opacity="0.8" />
      <rect x="104" y="62" width="9" height="7" rx="2" fill="#a86f40" />
      <rect x="70" y="76" width="10" height="7" rx="2" fill="#a86f40" />
      {/* 풀 윗면 */}
      <ellipse cx="80" cy="30" rx="72" ry="15" fill="#8fdc63" />
      <path d="M8 30 Q8 41 18 41 L142 41 Q152 41 152 30 Z" fill="#5fb544" />
      <path d="M18 41 v5 a3 3 0 0 0 6 0 v-5 M44 41 v7 a3 3 0 0 0 6 0 v-7 M104 41 v6 a3 3 0 0 0 6 0 v-6 M130 41 v4 a3 3 0 0 0 6 0 v-4" fill="#5fb544" />
      <ellipse cx="62" cy="25" rx="30" ry="6" fill="#a8e77f" opacity="0.7" />
      {/* 장식: 나무 / 덤불 / 꽃 */}
      {v === 0 && (
        <g>
          <rect x="128" y="8" width="6" height="18" rx="2" fill="#8a5a33" />
          <circle cx="131" cy="6" r="11" fill="#4fa83a" />
          <circle cx="124" cy="12" r="8" fill="#5cbc45" />
        </g>
      )}
      {v === 1 && (
        <g>
          <circle cx="24" cy="24" r="8" fill="#4fa83a" />
          <circle cx="33" cy="26" r="6" fill="#5cbc45" />
          <circle cx="128" cy="26" r="3" fill="#ffd166" />
          <circle cx="137" cy="28" r="3" fill="#ff8fab" />
        </g>
      )}
      {v === 2 && (
        <g>
          <rect x="22" y="6" width="6" height="20" rx="2" fill="#8a5a33" />
          <circle cx="25" cy="4" r="11" fill="#5cbc45" />
          <circle cx="132" cy="27" r="3" fill="#ffd166" />
        </g>
      )}
      {v === 3 && (
        <g>
          <circle cx="132" cy="24" r="8" fill="#4fa83a" />
          <circle cx="124" cy="27" r="5" fill="#5cbc45" />
          <circle cx="28" cy="28" r="3" fill="#ff8fab" />
          <circle cx="36" cy="27" r="3" fill="#ffd166" />
        </g>
      )}
    </svg>
  )
}

/** 지도 맨 위의 목표: 토익 600 성 */
export function Castle({ className = '' }: { className?: string }) {
  return (
    <svg className={`castle ${className}`} viewBox="0 0 120 120" aria-hidden="true">
      {/* 깃발 */}
      <rect x="59" y="2" width="2.5" height="26" fill="#8a5a33" />
      <path d="M61.5 3 L86 9 L61.5 16 Z" fill="#ff7a59" />
      <text x="70" y="12.5" fontSize="6.5" fontWeight="900" fill="#fff" textAnchor="middle">600</text>
      {/* 탑 지붕 */}
      <path d="M14 46 L26 22 L38 46 Z" fill="#ff9f43" />
      <path d="M82 46 L94 22 L106 46 Z" fill="#ff9f43" />
      <path d="M44 34 L60 8 L76 34 Z" fill="#ff8a2a" />
      {/* 벽 */}
      <rect x="16" y="46" width="20" height="60" rx="2" fill="#fbefdc" />
      <rect x="84" y="46" width="20" height="60" rx="2" fill="#fbefdc" />
      <rect x="46" y="34" width="28" height="72" rx="2" fill="#fff6e8" />
      <rect x="30" y="66" width="60" height="40" rx="2" fill="#f4e2c6" />
      {/* 성벽 톱니 */}
      {[30, 42, 54, 66, 78].map((x) => (
        <rect key={x} x={x} y="60" width="8" height="7" rx="1" fill="#f4e2c6" />
      ))}
      {/* 창문, 문 */}
      <rect x="22" y="58" width="8" height="11" rx="4" fill="#7cc4ff" />
      <rect x="90" y="58" width="8" height="11" rx="4" fill="#7cc4ff" />
      <rect x="55" y="44" width="10" height="13" rx="5" fill="#7cc4ff" />
      <path d="M52 106 V90 a8 8 0 0 1 16 0 V106 Z" fill="#a86f40" />
      {/* 아래 풀섬 */}
      <ellipse cx="60" cy="108" rx="58" ry="9" fill="#8fdc63" />
      <path d="M4 108 Q4 116 14 116 L106 116 Q116 116 116 108 Z" fill="#5fb544" />
    </svg>
  )
}

/** 뭉게구름 */
export function Cloud({ className = '' }: { className?: string }) {
  return (
    <svg className={`cloud ${className}`} viewBox="0 0 120 50" aria-hidden="true">
      <g fill="#fff">
        <ellipse cx="34" cy="34" rx="26" ry="15" />
        <ellipse cx="62" cy="24" rx="26" ry="20" />
        <ellipse cx="88" cy="34" rx="24" ry="14" />
        <rect x="14" y="32" width="94" height="16" rx="8" />
      </g>
    </svg>
  )
}
