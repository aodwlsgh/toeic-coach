import { describe, expect, it } from 'vitest'
import { inAppBrowserName, isIOS, kakaoOpenOutside } from './platform.ts'

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const KAKAO = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 25.1.0'
const INSTA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone14,5; iOS 18_0; ko_KR)'

describe('어디서 열렸는지', () => {
  it('카카오톡·인스타그램 안의 브라우저를 알아본다', () => {
    expect(inAppBrowserName(KAKAO)).toBe('카카오톡')
    expect(inAppBrowserName(INSTA)).toBe('인스타그램')
    expect(inAppBrowserName(SAFARI)).toBeNull()
  })
  it('iPhone인지 알아본다', () => {
    expect(isIOS(SAFARI, 5)).toBe(true)
    expect(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5)).toBe(true)
    expect(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0)).toBe(false)
    expect(isIOS('Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile Safari/537.36', 5)).toBe(false)
  })
  it('카카오톡에서 Safari로 여는 링크를 만든다', () => {
    expect(kakaoOpenOutside('https://a.b/c/')).toBe('kakaotalk://web/openExternal?url=https%3A%2F%2Fa.b%2Fc%2F')
  })
})
