// 앱이 어디에서 열렸는지 알아보는 작은 도구.
// iPhone은 카카오톡 안, 인스타그램 안, Safari, 홈 화면 앱이 서로 다른 "방"이라
// 한 방에서 로그인해도 다른 방에서는 로그인이 안 되어 있다.

/** 홈 화면 아이콘으로 열렸는지 */
export function isInstalled(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

const IN_APP: [RegExp, string][] = [
  [/KAKAOTALK/i, '카카오톡'],
  [/Instagram/i, '인스타그램'],
  [/FBAN|FBAV|FB_IAB/i, '페이스북'],
  [/\bLine\//i, '라인'],
  [/NAVER\(inapp/i, '네이버'],
  [/DaumApps/i, '다음'],
  [/everytimeApp/i, '에브리타임'],
]

/** 다른 앱(카카오톡 등) 안의 작은 브라우저라면 그 앱 이름, 아니면 null */
export function inAppBrowserName(ua: string = navigator.userAgent): string | null {
  for (const [re, name] of IN_APP) if (re.test(ua)) return name
  return null
}

/** iPhone·iPad인지 (요즘 iPad는 Mac처럼 보여서 터치로 한 번 더 확인) */
export function isIOS(ua: string = navigator.userAgent, touchPoints: number = navigator.maxTouchPoints ?? 0): boolean {
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)
}

/** 카카오톡 안에서 이 주소를 Safari로 바로 여는 링크 (카카오톡 전용) */
export function kakaoOpenOutside(url: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`
}
