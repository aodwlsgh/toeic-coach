// 앱 아이콘 PNG 만들기 (개발자용 도구 – 앱 안에는 포함되지 않음)
// 사용: node scripts/make-icons.ts
// 3D 달콩이(웃는 얼굴) 그림을 주황색 바탕 가운데에 놓는다.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const otter = `data:image/webp;base64,${readFileSync('src/assets/sky/otter-front-happy.webp').toString('base64')}`

// scale: 그림이 바탕에서 차지하는 비율, round: 모서리 둥글기(%)
const html = (px: number, scale: number, round = 0) => `<style>html,body{margin:0}
.b{width:${px}px;height:${px}px;border-radius:${round}%;background:radial-gradient(circle at 50% 38%,#ffd27a,#ffb547 60%,#f59a2c);display:grid;place-items:center;overflow:hidden}
img{width:${px * scale}px;height:${px * scale}px;margin-top:${px * 0.06}px}</style><div class="b"><img src="${otter}"></div>`

const targets: [string, number, number][] = [
  ['apple-touch-icon.png', 180, 1.0],
  ['pwa-192x192.png', 192, 1.0],
  ['pwa-512x512.png', 512, 1.0],
  ['pwa-512x512-maskable.png', 512, 0.78],
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, px, scale] of targets) {
  await page.setViewportSize({ width: px, height: px })
  await page.setContent(html(px, scale))
  await page.waitForTimeout(100)
  await page.screenshot({ path: `public/${name}` })
  console.log('만듦:', name)
}
// 브라우저 탭 아이콘: 작은 PNG를 SVG 안에 넣는다
await page.setViewportSize({ width: 96, height: 96 })
await page.setContent(html(96, 1.0, 22), { waitUntil: 'load' })
await page.evaluate(() => (document.body.style.background = 'transparent'))
const png = (await page.screenshot({ omitBackground: true })).toString('base64')
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><image href="data:image/png;base64,${png}" width="96" height="96"/></svg>\n`)
console.log('만듦: favicon.svg')
await browser.close()
