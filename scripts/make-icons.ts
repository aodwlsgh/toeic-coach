// 앱 아이콘 PNG 만들기 (개발자용 도구 – 앱 안에는 포함되지 않음)
// 사용: node scripts/make-icons.ts
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { DALKONG_BODY, DALKONG_FACES } from '../src/components/dalkong-art.ts'

const { chromium } = createRequire(import.meta.url)('playwright')
const inner = DALKONG_BODY + DALKONG_FACES.normal

// scale: 그림이 배경에서 차지하는 비율, round: 모서리 둥글기
const iconSvg = (scale: number, round = 0) => {
  const s = 200 * scale
  const off = (200 - s) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="${round}" fill="#FFB547"/>
  <g transform="translate(${off} ${off}) scale(${scale})">${inner}</g>
</svg>`
}

writeFileSync('public/favicon.svg', iconSvg(0.9, 40))

const targets: [string, number, number][] = [
  ['apple-touch-icon.png', 180, 0.82],
  ['pwa-192x192.png', 192, 0.82],
  ['pwa-512x512.png', 512, 0.82],
  ['pwa-512x512-maskable.png', 512, 0.62],
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, px, scale] of targets) {
  await page.setViewportSize({ width: px, height: px })
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${iconSvg(scale)}`)
  await page.screenshot({ path: `public/${name}` })
  console.log('만듦:', name)
}
await browser.close()
