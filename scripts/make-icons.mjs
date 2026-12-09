// 앱 아이콘 PNG 만들기 (개발자용 도구 – 앱 안에는 포함되지 않음)
// 사용: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

// Dalkong.tsx의 SVG 안쪽 그림을 그대로 가져온다 (JSX 속성 이름만 SVG용으로 바꿈)
const tsx = readFileSync(new URL('../src/components/Dalkong.tsx', import.meta.url), 'utf8')
const inner = tsx
  .slice(tsx.indexOf('>', tsx.indexOf('<svg')) + 1, tsx.indexOf('</svg>'))
  .replace(/\{\/\*.*?\*\/\}/g, '')
  .replace(/strokeWidth/g, 'stroke-width')
  .replace(/strokeLinecap/g, 'stroke-linecap')
  .replace(/strokeLinejoin/g, 'stroke-linejoin')

// scale: 그림이 배경에서 차지하는 비율, round: 모서리 둥글기
const iconSvg = (scale, round = 0) => {
  const s = 200 * scale
  const off = (200 - s) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="${round}" fill="#FFB547"/>
  <g transform="translate(${off} ${off}) scale(${scale})">${inner}</g>
</svg>`
}

writeFileSync(new URL('../public/favicon.svg', import.meta.url), iconSvg(0.9, 40))

const targets = [
  ['apple-touch-icon.png', 180, 0.82],
  ['pwa-192x192.png', 192, 0.82],
  ['pwa-512x512.png', 512, 0.82],
  ['pwa-512x512-maskable.png', 512, 0.62],
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [name, px, scale] of targets) {
  await page.setViewportSize({ width: px, height: px })
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${iconSvg(scale)}`,
  )
  await page.screenshot({ path: `public/${name}`, omitBackground: false })
  console.log('만듦:', name)
}
await browser.close()
