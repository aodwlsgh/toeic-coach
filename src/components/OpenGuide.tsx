import { useState } from 'react'
import { inAppBrowserName, isInstalled, isIOS, kakaoOpenOutside } from '../platform'

const APP_URL = () => window.location.origin + import.meta.env.BASE_URL

/**
 * 로그인이 오래 유지되는 곳에서 열었는지 알려 준다.
 * - 카카오톡·인스타그램 안: Safari로 옮기라고 안내 (주소 복사 버튼)
 * - iPhone Safari: 홈 화면에 추가한 뒤 그 아이콘으로 열라고 안내
 * - 홈 화면 앱이나 그 밖의 경우: 아무것도 보이지 않는다
 */
export default function OpenGuide() {
  const app = inAppBrowserName()
  if (app) return <InAppGuide app={app} />
  if (isIOS() && !isInstalled()) return <SafariGuide />
  return null
}

function InAppGuide({ app }: { app: string }) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const url = APP_URL()
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
  }
  return (
    <section className="open-guide is-warn" aria-label="Safari로 열어 주세요">
      <h2>지금은 {app} 안에서 열려 있어요</h2>
      <p>여기서 가입하면 다음에 홈 화면 앱으로 열 때 로그인이 풀려 있어요. Safari로 옮겨서 시작해 주세요.</p>
      <div className="open-guide-buttons">
        {app === '카카오톡' && (
          <a className="big-button" href={kakaoOpenOutside(url)}>
            Safari로 열기
          </a>
        )}
        <button type="button" className={app === '카카오톡' ? 'big-button soft' : 'big-button'} onClick={copy}>
          주소 복사하기
        </button>
      </div>
      {copied === 'ok' && <p className="open-guide-done" role="status">복사했어요. Safari 주소창에 붙여 넣으세요.</p>}
      {copied === 'fail' && (
        <p className="open-guide-done" role="status">
          복사가 안 됐어요. 이 주소를 길게 눌러 복사해 주세요: <span className="open-guide-url">{url}</span>
        </p>
      )}
      <ol>
        <li>화면 구석의 ⋯ 버튼(또는 공유 버튼)을 눌러요</li>
        <li>'Safari로 열기' 또는 '다른 브라우저로 열기'를 눌러요</li>
        <li>Safari에서 홈 화면에 추가하고, 그 아이콘으로 열어서 가입해요</li>
      </ol>
    </section>
  )
}

function SafariGuide() {
  return (
    <section className="open-guide" aria-label="홈 화면에 먼저 추가해 주세요">
      <h2>홈 화면에 먼저 추가해 주세요</h2>
      <p>Safari에서 로그인한 건 홈 화면 앱으로 이어지지 않아요. 홈 화면 아이콘으로 열어서 가입하면 로그인이 계속 유지돼요.</p>
      <ol>
        <li>아래쪽 공유 버튼(네모에 화살표)을 눌러요</li>
        <li>'홈 화면에 추가'를 눌러요 (안 보이면 목록을 아래로 내려 보세요)</li>
        <li>홈 화면에 생긴 달콩이 아이콘으로 열어요</li>
      </ol>
    </section>
  )
}
