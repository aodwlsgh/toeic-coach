// 학습 지도의 3D 그림들 (tools/sky3d 에서 3D로 만들어 찍은 webp 사진).
// manifest.json: 그림 크기(w, h, 픽셀)와 anchor(팻말·상자를 세울 자리, 가로·세로 비율)
import manifest from '../assets/sky/manifest.json'

const urls = import.meta.glob<string>('../assets/sky/*.webp', { eager: true, query: '?url', import: 'default' })

/** 그림을 2.5배 촘촘하게 찍어 두었다 → 화면 크기 = 그림 픽셀 ÷ 2.5 (폰 화면에서도 선명) */
const DENSITY = 2.5

type Entry = { w: number; h: number; anchor?: number[] }
const table = manifest as Record<string, Entry>

export type SkyName = keyof typeof manifest

export function skyArt(name: SkyName, scale = 1) {
  const m = table[name]
  return {
    src: urls[`../assets/sky/${name}.webp`],
    w: Math.round((m.w / DENSITY) * scale),
    h: Math.round((m.h / DENSITY) * scale),
    /** 그림 안에서 무언가를 세울 자리 (0~1 비율). 없으면 가운데 아래 */
    ax: m.anchor?.[0] ?? 0.5,
    ay: m.anchor?.[1] ?? 1,
  }
}

export const ISLAND_COUNT = 6
export const islandName = (i: number) => `island-${i % ISLAND_COUNT}` as SkyName

