// 학습 지도용 3D 그림 공방: 복셀(작은 블록) 섬, 돌 팻말, 상자, 성, 구름, 달콩이를 3D로 만들고 사진을 찍는다.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const SS = 2 // 크게 찍어서 줄이기 (계단 현상 없애기)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setClearColor(0x000000, 0)
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const col = (h) => new THREE.Color(h)
function jitter(hex, r, amt = 0.06) {
  const c = col(hex)
  const hsl = {}
  c.getHSL(hsl)
  c.setHSL(hsl.h + (r() - 0.5) * 0.02, hsl.s, Math.min(1, Math.max(0, hsl.l + (r() - 0.5) * amt * 2)))
  return c
}
const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o })

// 같은 모양 블록을 많이 그릴 때 한 번에 그리는 도우미
class Blocks {
  constructor() {
    this.items = new Map()
  }
  add(key, geo, pos, color, rot = null, scale = null) {
    if (!this.items.has(key)) this.items.set(key, { geo, list: [] })
    this.items.get(key).list.push({ pos, color, rot, scale })
  }
  build(material = std()) {
    const g = new THREE.Group()
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3()
    for (const { geo, list } of this.items.values()) {
      const mesh = new THREE.InstancedMesh(geo, material, list.length)
      list.forEach((it, i) => {
        q.setFromEuler(it.rot ?? new THREE.Euler())
        s.copy(it.scale ?? new THREE.Vector3(1, 1, 1))
        m.compose(it.pos, q, s)
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, it.color)
      })
      mesh.castShadow = true
      mesh.receiveShadow = true
      g.add(mesh)
    }
    return g
  }
}

const CUBE = new RoundedBoxGeometry(1, 1, 1, 2, 0.05)
const CAP = new RoundedBoxGeometry(1.04, 0.42, 1.04, 2, 0.08)
const DRIP = new RoundedBoxGeometry(0.34, 0.5, 0.22, 2, 0.06)
const LEAF = new RoundedBoxGeometry(1, 1, 1, 3, 0.16)
const SMALL = new RoundedBoxGeometry(1, 1, 1, 2, 0.12)

const GRASS = ['#86d24f', '#7cc947', '#90da57', '#78c443']
const DIRT_TOP = ['#c8935c', '#bb8652', '#d29d66', '#b47d4b']
const DIRT_MID = ['#a9774c', '#9d6c44', '#b38150', '#956641']
const STONE = ['#8f7e70', '#857466', '#9a897a', '#7c6c60']

/**
 * 떠 있는 복셀 섬. 가운데(팻말 자리)는 비워 두고, 장식은 가장자리에.
 * decor: 'tree' | 'bush' | 'flowers' | 'rock' | 'mush' 의 [이름, x, z] 목록
 */
function voxelIsland({ seed = 1, R = 4.3, RZ = 3.0, depth = 4, decor = [], bumps = 0.12, waterfall = null, tall = 0 }) {
  const r = rng(seed)
  const b = new Blocks()
  const top = new Map()
  const key = (x, z) => x + ',' + z
  const noise = new Map()
  for (let x = -Math.ceil(R) - 1; x <= Math.ceil(R) + 1; x++)
    for (let z = -Math.ceil(RZ) - 1; z <= Math.ceil(RZ) + 1; z++) noise.set(key(x, z), r())
  const dist = (x, z) => Math.hypot(x / R, z / RZ)
  const layers = depth + tall
  const lowest = new Map()
  for (let k = 0; k <= layers; k++) {
    const lim = k === 0 ? 1 : 0.92 - Math.pow(k / (layers + 0.6), 0.9) * 0.78
    for (const [kk, nz] of noise) {
      const [x, z] = kk.split(',').map(Number)
      const d = dist(x, z) + (nz - 0.5) * 0.28 + (k > 0 ? (r() - 0.5) * 0.12 : 0)
      if (d > lim) continue
      if (k > 0 && !top.has(kk)) continue
      const y = -k
      if (k === 0) {
        const raise = Math.abs(x) >= 2 && r() < bumps ? 1 : 0
        top.set(kk, raise)
        for (let h = 0; h <= raise; h++) {
          b.add('dirt', CUBE, new THREE.Vector3(x, -0.21 + h, z), jitter(DIRT_TOP[(r() * 4) | 0], r))
        }
        b.add('cap', CAP, new THREE.Vector3(x, 0.5 + raise - 0.0, z), jitter(GRASS[(r() * 4) | 0], r, 0.05))
      } else {
        const pal = k <= 1 ? DIRT_TOP : k <= Math.max(2, layers * 0.55) ? DIRT_MID : STONE
        const c = jitter(pal[(r() * 4) | 0], r, 0.07)
        c.multiplyScalar(1 - (k / (layers + 2)) * 0.22)
        b.add('dirt', CUBE, new THREE.Vector3(x, y - 0.21, z), c)
        lowest.set(kk, k)
      }
    }
  }
  // 풀이 옆으로 흘러내린 모양
  for (const [kk, raise] of top) {
    const [x, z] = kk.split(',').map(Number)
    const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    for (const [dx, dz] of sides) {
      if (top.has(key(x + dx, z + dz))) continue
      if (r() < 0.55) {
        const len = 0.35 + r() * 0.5
        const off = (r() - 0.5) * 0.6
        const px = x + dx * 0.53 + (dz !== 0 ? off : 0)
        const pz = z + dz * 0.53 + (dx !== 0 ? off : 0)
        const rot = dx !== 0 ? new THREE.Euler(0, Math.PI / 2, 0) : null
        b.add('drip', DRIP, new THREE.Vector3(px, 0.42 + raise - len / 2, pz), jitter('#74c043', r, 0.05), rot, new THREE.Vector3(1, len / 0.5, 1))
      }
    }
  }
  // 아래로 매달린 블록
  const bottoms = [...lowest.entries()].filter(([, k]) => k >= layers - 1)
  for (let i = 0; i < Math.min(3, bottoms.length); i++) {
    const [kk, k] = bottoms[(r() * bottoms.length) | 0]
    const [x, z] = kk.split(',').map(Number)
    b.add('dirt', CUBE, new THREE.Vector3(x, -k - 1.21, z), jitter(STONE[(r() * 4) | 0], r).multiplyScalar(0.8), null, new THREE.Vector3(0.86, 1, 0.86))
  }
  const topY = (x, z) => 0.71 + (top.get(key(Math.round(x), Math.round(z))) ?? 0)
  for (const [name, x, z, size = 1] of decor) {
    const y = topY(x, z)
    if (name === 'tree') addTree(b, r, x, y, z, size)
    if (name === 'bush') addBush(b, r, x, y, z, size)
    if (name === 'flowers') addFlowers(b, r, x, y, z)
    if (name === 'rock') addRock(b, r, x, y, z)
    if (name === 'mush') addMush(b, r, x, y, z)
  }
  const g = b.build()
  if (waterfall) g.add(addWaterfall(waterfall, layers))
  g.userData.anchor = new THREE.Vector3(0, 0.71, 0)
  return g
}

function addTree(b, r, x, y, z, s = 1) {
  const h = 1.6 * s
  b.add('trunk', SMALL, new THREE.Vector3(x, y + h / 2, z), jitter('#7b4f2c', r), null, new THREE.Vector3(0.42 * s, h, 0.42 * s))
  const greens = ['#5cb83c', '#4ea935', '#68c447', '#57b13a']
  const lv = [
    [0, h + 0.35 * s, 0, 1.7],
    [0, h + 1.25 * s, 0, 1.2],
    [0.55, h + 0.75 * s, 0.35, 0.9],
    [-0.55, h + 0.7 * s, -0.25, 0.95],
    [0.1, h + 1.95 * s, 0.05, 0.62],
  ]
  for (const [dx, dy, dz, w] of lv) {
    const ww = w * s
    b.add('leaf', LEAF, new THREE.Vector3(x + dx * s, y + dy, z + dz * s), jitter(greens[(r() * 4) | 0], r, 0.05), null, new THREE.Vector3(ww, ww * 0.82, ww))
  }
}
function addBush(b, r, x, y, z, s = 1) {
  const greens = ['#62be42', '#57b23a', '#6fca4c']
  b.add('leaf', LEAF, new THREE.Vector3(x, y + 0.32 * s, z), jitter(greens[0], r), null, new THREE.Vector3(0.85 * s, 0.68 * s, 0.85 * s))
  b.add('leaf', LEAF, new THREE.Vector3(x + 0.45 * s, y + 0.22 * s, z + 0.2), jitter(greens[1], r), null, new THREE.Vector3(0.55 * s, 0.45 * s, 0.55 * s))
  b.add('leaf', LEAF, new THREE.Vector3(x - 0.38 * s, y + 0.2 * s, z + 0.25), jitter(greens[2], r), null, new THREE.Vector3(0.5 * s, 0.4 * s, 0.5 * s))
}
function addFlowers(b, r, x, y, z) {
  const cs = ['#ff8fb4', '#ffd34d', '#ffffff', '#ff9e6b', '#c99bff']
  for (let i = 0; i < 5; i++) {
    const px = x + (r() - 0.5) * 1.1, pz = z + (r() - 0.5) * 1.1
    b.add('stem', SMALL, new THREE.Vector3(px, y + 0.1, pz), col('#4e9e33'), null, new THREE.Vector3(0.07, 0.2, 0.07))
    b.add('petal', SMALL, new THREE.Vector3(px, y + 0.24, pz), col(cs[(r() * cs.length) | 0]), null, new THREE.Vector3(0.2, 0.14, 0.2))
  }
}
function addRock(b, r, x, y, z) {
  b.add('rock', SMALL, new THREE.Vector3(x, y + 0.22, z), jitter('#b9b2a8', r), new THREE.Euler(0, 0.4, 0), new THREE.Vector3(0.7, 0.45, 0.6))
  b.add('rock', SMALL, new THREE.Vector3(x + 0.42, y + 0.14, z + 0.2), jitter('#a9a196', r), new THREE.Euler(0, 0.9, 0), new THREE.Vector3(0.4, 0.28, 0.4))
}
function addMush(b, r, x, y, z) {
  b.add('stem', SMALL, new THREE.Vector3(x, y + 0.2, z), col('#f6ead6'), null, new THREE.Vector3(0.18, 0.4, 0.18))
  b.add('petal', SMALL, new THREE.Vector3(x, y + 0.45, z), col('#ff6b5a'), null, new THREE.Vector3(0.5, 0.22, 0.5))
}
function addWaterfall({ x, z }, layers) {
  const g = new THREE.Group()
  const len = layers + 2.5
  const mat = std({ color: '#8fd8ff', roughness: 0.25, transparent: true, opacity: 0.85, emissive: '#5bbcff', emissiveIntensity: 0.25 })
  const w = new THREE.Mesh(new THREE.BoxGeometry(1.3, len, 0.3), mat)
  w.position.set(x, 0.55 - len / 2, z + 0.55)
  g.add(w)
  const foamMat = std({ color: '#ffffff', roughness: 0.4, transparent: true, opacity: 0.8 })
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.05), foamMat)
    f.position.set(x - 0.4 + (i % 3) * 0.4, 0.1 - i * (len / 9), z + 0.72)
    g.add(f)
  }
  const mist = std({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.75, emissive: '#ffffff', emissiveIntensity: 0.3 })
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.45 + i * 0.08, 20, 14), mist)
    m.position.set(x - 0.6 + i * 0.4, 0.55 - len, z + 0.6)
    g.add(m)
  }
  return g
}

/* ---------------- 돌 팻말 ---------------- */
function archShape(w, h) {
  const s = new THREE.Shape()
  const r = w / 2
  s.moveTo(-r, 0)
  s.lineTo(r, 0)
  s.lineTo(r, h - r)
  s.absarc(0, h - r, r, 0, Math.PI, false)
  s.lineTo(-r, 0)
  return s
}
function roundRectShape(w, h, rad) {
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + rad, y)
  s.lineTo(x + w - rad, y)
  s.quadraticCurveTo(x + w, y, x + w, y + rad)
  s.lineTo(x + w, y + h - rad)
  s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  s.lineTo(x + rad, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - rad)
  s.lineTo(x, y + rad)
  s.quadraticCurveTo(x, y, x + rad, y)
  return s
}
const ext = (shape, depth, bevel = 0.08, seg = 5) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: 32 })

function tablet(kind) {
  const g = new THREE.Group()
  const face = { locked: '#d8d0c4', done: '#ddd6cb', current: '#ff9b3d', story: '#a8d8ff' }[kind]
  const stone = std({ color: face, roughness: kind === 'current' ? 0.45 : 0.9, emissive: kind === 'current' ? '#ff6a00' : '#000000', emissiveIntensity: kind === 'current' ? 0.28 : 0 })
  const body = new THREE.Mesh(ext(archShape(1.7, 2.0), 0.55, 0.14, 6), stone)
  body.position.set(0, 0.32, -0.28)
  body.castShadow = body.receiveShadow = true
  g.add(body)
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.36, 1.2, 3, 0.1), std({ color: kind === 'current' ? '#e27a26' : kind === 'story' ? '#7fb6e6' : '#b9b0a3' }))
  base.position.set(0, 0.18, 0)
  base.castShadow = base.receiveShadow = true
  g.add(base)
  const fz = 0.27 + 0.14 + 0.02
  if (kind === 'locked') {
    const gold = std({ color: '#f7c133', metalness: 0.3, roughness: 0.3 })
    const silver = std({ color: '#c9ced6', metalness: 0.7, roughness: 0.28 })
    const lb = new THREE.Mesh(ext(roundRectShape(0.82, 0.66, 0.14), 0.16, 0.06), gold)
    lb.position.set(0, 1.12, fz)
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 16, 40, Math.PI), silver)
    sh.position.set(0, 1.45, fz + 0.1)
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 16), silver)
    l1.position.set(-0.25, 1.4, fz + 0.1)
    const l2 = l1.clone()
    l2.position.x = 0.25
    const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 20), std({ color: '#6b4a12' }))
    kh.rotation.x = Math.PI / 2
    kh.position.set(0, 1.16, fz + 0.24)
    for (const m of [lb, sh, l1, l2, kh]) {
      m.castShadow = true
      g.add(m)
    }
  }
  if (kind === 'done') {
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 48), std({ color: '#3fbf53', roughness: 0.4 }))
    disk.rotation.x = Math.PI / 2
    disk.position.set(0, 1.22, fz + 0.06)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 12, 48), std({ color: '#ffffff', roughness: 0.4 }))
    ring.position.set(0, 1.22, fz + 0.12)
    const s = new THREE.Shape()
    s.moveTo(-0.3, 0.02)
    s.lineTo(-0.1, -0.2)
    s.lineTo(0.32, 0.24)
    s.lineTo(0.22, 0.33)
    s.lineTo(-0.1, 0.0)
    s.lineTo(-0.2, 0.11)
    s.lineTo(-0.3, 0.02)
    const ck = new THREE.Mesh(ext(s, 0.08, 0.03, 3), std({ color: '#ffffff', roughness: 0.35 }))
    ck.position.set(0, 1.2, fz + 0.15)
    for (const m of [disk, ring, ck]) {
      m.castShadow = true
      g.add(m)
    }
  }
  if (kind === 'current') {
    const s = new THREE.Shape()
    s.moveTo(-0.28, -0.4)
    s.lineTo(0.45, 0)
    s.lineTo(-0.28, 0.4)
    s.lineTo(-0.28, -0.4)
    const tri = new THREE.Mesh(ext(s, 0.12, 0.07, 4), std({ color: '#ffffff', roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.15 }))
    tri.position.set(0, 1.18, fz)
    tri.castShadow = true
    g.add(tri)
  }
  if (kind === 'story') {
    const cover = std({ color: '#3f7fd6', roughness: 0.6 })
    const page = std({ color: '#fffaf0', roughness: 0.8 })
    for (const sgn of [-1, 1]) {
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.66, 0.06, 2, 0.02), cover)
      c.position.set(sgn * 0.26, 1.18, fz + 0.06)
      c.rotation.y = -sgn * 0.32
      const p = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.58, 0.06, 2, 0.02), page)
      p.position.set(sgn * 0.25, 1.2, fz + 0.13)
      p.rotation.y = -sgn * 0.32
      for (const m of [c, p]) {
        m.castShadow = true
        g.add(m)
      }
    }
  }
  g.userData.anchor = new THREE.Vector3(0, 0, 0)
  return g
}

/* ---------------- 보물 상자 ---------------- */
function chest() {
  const g = new THREE.Group()
  const wood = std({ color: '#d0862f', roughness: 0.55 })
  const gold = std({ color: '#ffcf3f', metalness: 0.6, roughness: 0.25, emissive: '#ffb400', emissiveIntensity: 0.12 })
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.2, 1.4, 3, 0.1), wood)
  body.position.y = 0.6
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2, 32, 1, false, 0, Math.PI), wood)
  lid.rotation.z = Math.PI / 2
  lid.rotation.y = 0
  lid.position.y = 1.2
  const lidG = new THREE.Group()
  lidG.add(lid)
  for (const x of [-0.75, 0.75]) {
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.26, 1.24, 1.46, 2, 0.05), gold)
    band.position.set(x, 0.6, 0)
    g.add(band)
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.73, 0.26, 32, 1, false, 0, Math.PI), gold)
    lb.rotation.z = Math.PI / 2
    lb.position.set(x, 1.2, 0)
    lidG.add(lb)
  }
  const rim = new THREE.Mesh(new RoundedBoxGeometry(2.28, 0.16, 1.48, 2, 0.05), gold)
  rim.position.y = 1.2
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.56, 0.12, 2, 0.06), gold)
  plate.position.set(0, 1.02, 0.74)
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16), std({ color: '#5a3a0a' }))
  hole.rotation.x = Math.PI / 2
  hole.position.set(0, 1.0, 0.81)
  g.add(body, lidG, rim, plate, hole)
  // 반짝이는 동전
  for (const [x, z, ry] of [[-1.35, 0.6, 0.3], [1.3, 0.75, 1.1], [1.55, 0.2, 0.2], [-1.15, 1.0, 1.4]]) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 24), gold)
    coin.position.set(x, 0.04, z)
    coin.rotation.set(0, ry, 0)
    g.add(coin)
  }
  g.traverse((m) => m.isMesh && ((m.castShadow = true), (m.receiveShadow = true)))
  g.userData.anchor = new THREE.Vector3(0, 0, 0)
  return g
}

/* ---------------- 성 ---------------- */
function textTexture(text, { w = 256, h = 128, bg = '#ff6b4a', fg = '#ffffff', font = 'bold 84px sans-serif' } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')
  x.fillStyle = bg
  x.fillRect(0, 0, w, h)
  x.fillStyle = fg
  x.font = font
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(text, w / 2, h / 2 + 4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function castle() {
  const g = new THREE.Group()
  const wall = std({ color: '#f3e6cf', roughness: 0.8 })
  const wall2 = std({ color: '#e6d5b8', roughness: 0.8 })
  const blue = std({ color: '#4d7fe0', roughness: 0.5 })
  const orange = std({ color: '#ff8a3d', roughness: 0.5 })
  const win = std({ color: '#3b5ea8', roughness: 0.3 })
  const add = (m, x, y, z) => {
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  add(new THREE.Mesh(new RoundedBoxGeometry(3.6, 1.8, 2.2, 2, 0.06), wall), 0, 0.9, 0)
  for (let i = 0; i < 6; i++) add(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.4, 0.42, 2, 0.05), wall2), -1.5 + i * 0.6, 2.0, 1.0)
  add(new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.6, 1.6, 2, 0.06), wall), 0, 2.1, -0.4)
  const door = add(new THREE.Mesh(ext(archShape(0.7, 1.0), 0.1, 0.03), std({ color: '#8a5a32' })), 0, 0, 1.08)
  door.position.z = 1.08
  for (const x of [-0.5, 0.5]) add(new THREE.Mesh(ext(archShape(0.3, 0.5), 0.06, 0.02), win), x, 2.6, 0.42)
  const towers = [
    [-1.9, 0.9, 3.2, 0.62, blue],
    [1.9, 0.9, 3.2, 0.62, blue],
    [0, -0.4, 4.6, 0.7, orange],
  ]
  for (const [x, z, h, rr, roof] of towers) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.05, h, 32), wall), x, h / 2, z)
    add(new THREE.Mesh(new THREE.ConeGeometry(rr * 1.35, 1.5, 32), roof), x, h + 0.75, z)
    add(new THREE.Mesh(ext(archShape(0.28, 0.45), 0.06, 0.02), win), x, h - 1.0, z + rr - 0.02)
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), std({ color: '#7b5a3a' })), 0, 6.5, -0.4)
  const flag = add(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6), new THREE.MeshStandardMaterial({ map: textTexture('600'), side: THREE.DoubleSide, roughness: 0.7 })), 0.57, 6.8, -0.4)
  flag.rotation.y = -0.25
  return g
}

/* ---------------- 구름 ---------------- */
function cloud(seed) {
  const r = rng(seed)
  const g = new THREE.Group()
  const m = std({ color: '#ffffff', roughness: 1, emissive: '#dfefff', emissiveIntensity: 0.35 })
  const n = 7 + ((r() * 4) | 0)
  for (let i = 0; i < n; i++) {
    const rad = 0.7 + r() * 0.8
    const s = new THREE.Mesh(new THREE.SphereGeometry(rad, 32, 20), m)
    s.position.set((i / (n - 1) - 0.5) * 5.2 + (r() - 0.5) * 0.6, rad * 0.55 + r() * 0.3 * (1 - Math.abs(i / (n - 1) - 0.5) * 2) * 2, (r() - 0.5) * 1.2)
    g.add(s)
  }
  return g
}

/* ---------------- 나무 간판 / START 표지판 ---------------- */
function woodTexture(w, h, planks, text = '') {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')
  const r = rng(7)
  const ph = h / planks
  for (let i = 0; i < planks; i++) {
    const base = ['#b97a43', '#ad6f3b', '#c08048'][i % 3]
    x.fillStyle = base
    x.fillRect(0, i * ph, w, ph)
    for (let k = 0; k < 14; k++) {
      x.strokeStyle = `rgba(90,50,20,${0.08 + r() * 0.1})`
      x.lineWidth = 1 + r() * 2
      x.beginPath()
      const yy = i * ph + r() * ph
      x.moveTo(0, yy)
      for (let xx = 0; xx <= w; xx += w / 8) x.lineTo(xx, yy + (r() - 0.5) * 6)
      x.stroke()
    }
    x.fillStyle = 'rgba(70,35,10,0.45)'
    x.fillRect(0, i * ph + ph - 3, w, 3)
    x.fillStyle = 'rgba(255,230,190,0.18)'
    x.fillRect(0, i * ph, w, 2)
  }
  if (text) {
    x.font = `900 ${h * 0.56}px sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineWidth = h * 0.08
    x.strokeStyle = '#6a3d18'
    x.strokeText(text, w / 2, h / 2 + 4)
    x.fillStyle = '#fff7e8'
    x.fillText(text, w / 2, h / 2 + 4)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function board(W, H, text, planks) {
  const g = new THREE.Group()
  const geo = ext(roundRectShape(W, H, 0.22), 0.3, 0.1, 4)
  // 앞면에 나무 무늬 (UV를 0~1로 맞춘다)
  const pos = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, (pos.getY(i) + H / 2) / H)
  const tex = woodTexture(1024, Math.round((1024 * H) / W), planks, text)
  const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })
  const side = std({ color: '#7d4a1f', roughness: 0.8 })
  const m = new THREE.Mesh(geo, [front, side])
  m.castShadow = m.receiveShadow = true
  g.add(m)
  const frame = new THREE.Mesh(ext(roundRectShape(W + 0.24, H + 0.24, 0.3), 0.22, 0.06, 3), std({ color: '#6f3f18', roughness: 0.8 }))
  frame.position.z = -0.06
  g.add(frame)
  for (const [nx, ny] of [[-W / 2 + 0.25, H / 2 - 0.25], [W / 2 - 0.25, H / 2 - 0.25]]) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), std({ color: '#5a3a22', metalness: 0.4, roughness: 0.4 }))
    n.position.set(nx, ny, 0.42)
    g.add(n)
  }
  return g
}
function startSign() {
  const g = new THREE.Group()
  const post = std({ color: '#8a5528', roughness: 0.8 })
  for (const x of [-0.9, 0.9]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(0.26, 2.0, 0.26, 2, 0.06), post)
    p.position.set(x, 1.0, -0.1)
    p.castShadow = true
    g.add(p)
  }
  const b = board(2.8, 1.0, 'START', 2)
  b.position.set(0, 1.55, 0)
  b.rotation.z = 0.05
  g.add(b)
  return g
}

/* ---------------- 트로피 ---------------- */
function trophy() {
  const g = new THREE.Group()
  const gold = std({ color: '#ffc531', metalness: 0.35, roughness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.12 })
  const pts = [
    [0.0, 0], [0.75, 0], [0.75, 0.18], [0.5, 0.25], [0.18, 0.4], [0.14, 0.9], [0.3, 1.05], [0.95, 1.35], [1.02, 2.3], [0.95, 2.32], [0.0, 2.3],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), gold)
  g.add(cup)
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 12, 32, Math.PI * 1.2), gold)
    h.position.set(s * 1.0, 1.85, 0)
    h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI * 1.5 + Math.PI * 0.2 + Math.PI
    g.add(h)
  }
  const st = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const rr = i % 2 ? 0.17 : 0.4
    if (i) st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    else st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  const star = new THREE.Mesh(ext(st, 0.06, 0.04, 3), std({ color: '#fff4c2', metalness: 0.3, roughness: 0.3 }))
  star.position.set(0, 1.75, 0.92)
  g.add(star)
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.35, 1.0, 2, 0.06), std({ color: '#8a5a32', roughness: 0.6 }))
  base.position.y = -0.17
  g.add(base)
  g.traverse((m) => m.isMesh && (m.castShadow = true))
  return g
}

/* ---------------- 달콩이 (3D) ---------------- */
function otter() {
  const g = new THREE.Group()
  const fur = std({ color: '#8a5a3b', roughness: 0.75 })
  const fur2 = std({ color: '#a86f48', roughness: 0.75 })
  const cream = std({ color: '#f3d9bf', roughness: 0.7 })
  const dark = std({ color: '#3b2618', roughness: 0.35 })
  const white = std({ color: '#ffffff', roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.4 })
  const pink = std({ color: '#ff9a8b', roughness: 0.7, transparent: true, opacity: 0.85 })
  const S = (r, mat, [x, y, z], [sx, sy, sz] = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat)
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  // 꼬리
  const tail = S(0.42, fur2, [0.55, 0.45, -0.8], [1, 0.8, 1.6])
  tail.rotation.y = 0.6
  // 몸
  S(1.0, fur, [0, 1.0, 0], [1.0, 1.0, 0.9])
  S(0.72, cream, [0, 0.95, 0.42], [0.9, 0.95, 0.55])
  // 발
  S(0.3, fur2, [-0.45, 0.16, 0.55], [1.1, 0.6, 1.3])
  S(0.3, fur2, [0.45, 0.16, 0.55], [1.1, 0.6, 1.3])
  // 머리
  S(1.08, fur, [0, 2.4, 0.05], [1.05, 0.95, 0.95])
  S(0.62, cream, [0, 2.2, 0.72], [1.35, 0.9, 0.62])
  S(0.13, dark, [0, 2.38, 1.08], [1.35, 0.95, 0.9])
  // 눈 (웃는 눈: 반달)
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 12, 24, Math.PI), dark)
    eye.position.set(s * 0.42, 2.6, 0.93)
    eye.rotation.set(-0.25, s * 0.35, 0)
    g.add(eye)
    S(0.17, pink, [s * 0.68, 2.22, 0.78], [1, 0.6, 0.35])
    // 귀
    S(0.25, fur, [s * 0.82, 3.18, 0.05], [1, 0.9, 0.7])
    S(0.13, std({ color: '#d9a47e' }), [s * 0.82, 3.17, 0.2], [1, 0.9, 0.4])
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 24, Math.PI), dark)
  mouth.position.set(0, 2.17, 1.1)
  mouth.rotation.set(0.2, 0, Math.PI)
  g.add(mouth)
  S(0.06, white, [-0.36, 2.7, 1.0])
  // 팔 + 조개
  for (const s of [-1, 1]) {
    const arm = S(0.24, fur, [s * 0.42, 1.25, 0.78], [1, 1.5, 1])
    arm.rotation.z = s * 0.7
  }
  const shell = S(0.36, std({ color: '#f28aa5', roughness: 0.45 }), [0, 1.35, 0.98], [1.1, 0.85, 0.45])
  shell.rotation.x = -0.3
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), std({ color: '#ffc9d6' }))
    rib.position.set(i * 0.12, 1.33, 1.13)
    rib.rotation.z = i * 0.22
    g.add(rib)
  }
  return g
}

/* ---------------- 사진 찍기 ---------------- */
function lights(scene, box, { sun = 2.7 } = {}) {
  scene.add(new THREE.HemisphereLight('#d8ecff', '#8a6a4a', 1.25))
  const d = new THREE.DirectionalLight('#fff1dc', sun)
  const c = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3()).length()
  d.position.copy(c).add(new THREE.Vector3(-0.55, 1, 0.75).normalize().multiplyScalar(size * 1.5))
  d.target.position.copy(c)
  d.castShadow = true
  d.shadow.mapSize.set(2048, 2048)
  const sc = d.shadow.camera
  sc.left = sc.bottom = -size
  sc.right = sc.top = size
  sc.near = 0.1
  sc.far = size * 4
  d.shadow.bias = -0.0005
  d.shadow.normalBias = 0.02
  scene.add(d, d.target)
  const f = new THREE.DirectionalLight('#bcd8ff', 0.7)
  f.position.copy(c).add(new THREE.Vector3(1, 0.3, 0.6).multiplyScalar(size))
  scene.add(f)
}

export function shoot(obj, { ppu = 0, width = 480, az = 0.62, el = 0.5, sun, envI = 0.18, extraAnchors = {} } = {}) {
  const scene = new THREE.Scene()
  scene.environment = ENV
  scene.environmentIntensity = envI
  scene.add(obj)
  obj.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(obj)
  lights(scene, box, { sun })
  const c = box.getCenter(new THREE.Vector3())
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000)
  cam.position.copy(c).add(dir.multiplyScalar(60))
  cam.lookAt(c)
  cam.updateMatrixWorld(true)
  const inv = cam.matrixWorldInverse
  let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity
  const v = new THREE.Vector3()
  obj.traverse((m) => {
    if (!m.isMesh) return
    const bb = new THREE.Box3().setFromObject(m)
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(inv)
      mnx = Math.min(mnx, v.x); mxx = Math.max(mxx, v.x); mny = Math.min(mny, v.y); mxy = Math.max(mxy, v.y)
    }
  })
  const pad = 0.15
  Object.assign(cam, { left: mnx - pad, right: mxx + pad, top: mxy + pad, bottom: mny - pad })
  cam.updateProjectionMatrix()
  if (ppu) width = Math.round(ppu * (cam.right - cam.left))
  const W = width * SS
  const H = Math.round((W * (cam.top - cam.bottom)) / (cam.right - cam.left))
  renderer.setSize(W, H, false)
  renderer.render(scene, cam)
  // 줄여서 깔끔하게 + 투명한 가장자리 잘라내기
  const small = document.createElement('canvas')
  small.width = width
  small.height = Math.round(H / SS)
  const sx = small.getContext('2d')
  sx.imageSmoothingQuality = 'high'
  sx.drawImage(renderer.domElement, 0, 0, small.width, small.height)
  const data = sx.getImageData(0, 0, small.width, small.height).data
  let x0 = small.width, y0 = small.height, x1 = 0, y1 = 0
  for (let y = 0; y < small.height; y++)
    for (let x = 0; x < small.width; x++)
      if (data[(y * small.width + x) * 4 + 3] > 6) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  const out = document.createElement('canvas')
  out.width = x1 - x0 + 1
  out.height = y1 - y0 + 1
  out.getContext('2d').drawImage(small, -x0, -y0)
  const anchors = {}
  const all = { anchor: obj.userData.anchor, ...extraAnchors }
  for (const [k, p] of Object.entries(all)) {
    if (!p) continue
    const q = p.clone().project(cam)
    const px = ((q.x + 1) / 2) * small.width - x0
    const py = ((1 - q.y) / 2) * small.height - y0
    anchors[k] = [+(px / out.width).toFixed(4), +(py / out.height).toFixed(4)]
  }
  scene.remove(obj)
  return { url: out.toDataURL('image/webp', 0.86), w: out.width, h: out.height, anchors }
}

const ISLANDS = [
  { seed: 11, decor: [['tree', -2.6, -1, 1], ['flowers', 2.4, 0.6], ['bush', 2.2, -1.4, 0.9]] },
  { seed: 23, decor: [['tree', 2.6, -1.1, 1.05], ['rock', -2.6, 0.6], ['flowers', -2.2, -1.2]] },
  { seed: 37, decor: [['bush', -2.6, -0.6, 1.1], ['tree', 2.4, -1.4, 0.85], ['mush', 2.6, 1]] },
  { seed: 41, decor: [['tree', -2.4, -1.3, 0.9], ['tree', 2.7, -0.9, 1.1], ['flowers', -2.6, 1]] },
  { seed: 58, decor: [['flowers', -2.4, 0.5], ['bush', 2.6, -0.7, 1], ['rock', 2.2, 1.2], ['mush', -2.6, -1.2]] },
  { seed: 66, decor: [['tree', 2.5, -1.2, 0.95], ['bush', -2.5, -1.1, 0.9], ['flowers', 2.3, 1.1]] },
]

export const assets = {
  ...Object.fromEntries(ISLANDS.map((o, i) => [`island-${i}`, () => shoot(voxelIsland(o), { ppu: 46 })])),
  'tab-locked': () => shoot(tablet('locked'), { ppu: 70, az: 0.35, el: 0.28 }),
  'tab-done': () => shoot(tablet('done'), { ppu: 70, az: 0.35, el: 0.28 }),
  'tab-current': () => shoot(tablet('current'), { ppu: 70, az: 0.35, el: 0.28 }),
  'tab-story': () => shoot(tablet('story'), { ppu: 70, az: 0.35, el: 0.28 }),
  chest: () => shoot(chest(), { ppu: 66, az: 0.45, el: 0.4 }),
  'castle-island': () => {
    const g = new THREE.Group()
    const isl = voxelIsland({ seed: 91, R: 3.2, RZ: 2.4, depth: 6, decor: [['tree', -2.4, 1.2, 0.8], ['bush', 2.4, 1.3, 0.8]] })
    const c = castle()
    c.position.set(0, 0.71, -0.4)
    c.scale.setScalar(0.85)
    g.add(isl, c)
    return shoot(g, { ppu: 40 })
  },
  'hero-island': () => {
    const g = new THREE.Group()
    const isl = voxelIsland({ seed: 5, R: 2.8, RZ: 2.0, depth: 4, decor: [['flowers', 2.0, 0.8], ['bush', -2.0, -0.8, 0.8]] })
    const o = otter()
    o.position.set(0, 0.71, 0.2)
    o.scale.setScalar(0.92)
    g.add(isl, o)
    return shoot(g, { ppu: 52, az: 0.4, el: 0.35 })
  },
  'cloud-0': () => shoot(cloud(3), { ppu: 44, az: 0, el: 0.15 }),
  'cloud-1': () => shoot(cloud(8), { ppu: 44, az: 0, el: 0.15 }),
  'cloud-2': () => shoot(cloud(13), { ppu: 44, az: 0, el: 0.15 }),
  'far-0': () => shoot(voxelIsland({ seed: 101, R: 2.6, RZ: 2, depth: 4, tall: 5, decor: [['tree', -1, -0.6, 1], ['tree', 1.2, 0.4, 0.8]], waterfall: { x: 1, z: 1 } }), { ppu: 34 }),
  'far-1': () => shoot(voxelIsland({ seed: 202, R: 3.0, RZ: 2.2, depth: 3, decor: [['tree', 0.5, -0.5, 1.1], ['bush', -1.6, 0.6, 0.9]] }), { ppu: 34 }),
  'far-2': () => shoot(voxelIsland({ seed: 303, R: 2.2, RZ: 1.8, depth: 4, tall: 7, decor: [['tree', 0, -0.4, 1]], waterfall: { x: -0.5, z: 1 } }), { ppu: 34 }),
  board: () => shoot(board(6.4, 2.0, '', 3), { ppu: 120, az: 0, el: 0.05 }),
  start: () => shoot(startSign(), { ppu: 70, az: 0.3, el: 0.15 }),
  trophy: () => shoot(trophy(), { ppu: 66, az: 0.2, el: 0.2 }),
}
window.assets = assets
window.ready = true
