// 3D 쮸리: 빨간 벨벳 리본을 단 곱슬곱슬 강아지 (사용자의 강아지 사진을 보고 만든 오리지널 캐릭터).
// 달콩이(otter.js)와 같은 뼈대(머리 위치·크기, 목, 팔, 자세)를 써서, 모자·안경·목 아이템 그림을 함께 쓸 수 있다.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { addFur, bodyZ, book, faceTo, gloss, HEAD, headPivot, limb, onHead, POSES, scallop, smooth, sphere } from './otter.js'

const D = {
  red: '#84462a', // 붉은 갈색 곱슬 털 (사진처럼 차분한 적갈색)
  redDark: '#6e3820',
  redLight: '#975534',
  white: '#f3ece3',
  nose: '#2f1d18',
  eye: '#140b07',
  velvet: '#8c0f1b',
}

/** 곱슬 털결: 작은 동그라미(고리)를 잔뜩 그린 울퉁불퉁 지도 */
let CURL = null
function curlBump() {
  if (CURL) return CURL
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')
  x.fillStyle = '#7a7a7a'
  x.fillRect(0, 0, 512, 512)
  let seed = 11
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 2600; i++) {
    const px = rnd() * 512, py = rnd() * 512, r = 4 + rnd() * 7
    const v = 150 + rnd() * 90
    x.strokeStyle = `rgb(${v},${v},${v})`
    x.lineWidth = 1.6 + rnd() * 1.6
    x.beginPath()
    const a0 = rnd() * Math.PI * 2
    x.arc(px, py, r, a0, a0 + Math.PI * (1.2 + rnd() * 0.7))
    x.stroke()
    x.fillStyle = 'rgba(40,40,40,0.35)'
    x.beginPath()
    x.arc(px + 1, py + 1, r * 0.45, 0, Math.PI * 2)
    x.fill()
  }
  CURL = new THREE.CanvasTexture(c)
  CURL.wrapS = CURL.wrapT = THREE.RepeatWrapping
  CURL.repeat.set(4, 4)
  return CURL
}
/** 곱슬 털 재질. len = 털 길이 */
const curly = (color, len = 0.1, sheen = '#c98a66') => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.5, bumpMap: curlBump(), bumpScale: 0.9 })
  m.userData.fur = len
  return m
}
const whiteFur = (len = 0.1) => curly(D.white, len, '#ffffff')

/** 머리 겉면 위의 곱슬 뭉치 하나 */
function puffOnHead(H, x, y, r, mat, lift = -0.05) {
  const p = onHead(x, y, lift)
  const s = sphere(H, r, mat, p.p, [1, 0.9, 0.85], 32)
  faceTo(s, p.n)
  return s
}

/** 몸통: 달콩이와 같은 서양배 모양, 색만 강아지 (붉은 털 + 가슴의 흰 털) */
function dogBody(g) {
  const geo = new THREE.SphereGeometry(1, 192, 140)
  const P = geo.attributes.position, cols = []
  const red = new THREE.Color(D.red), white = new THREE.Color(D.white), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) {
    const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i)
    const widen = 1 + 0.2 * (1 - smooth(-0.9, 0.45, uy))
    const x = ux * 1.02 * widen, y = 1.38 + uy * 1.34, z = uz * 0.95 * widen
    P.setXYZ(i, x, y, z)
    // 가슴부터 배까지 흰 털 (위는 넓고 아래로 갈수록 좁아짐)
    const rx = 0.5 + 0.25 * smooth(1.0, 2.4, y)
    const d = Math.pow(x / rx, 2) + Math.pow((y - 1.75) / 1.05, 2)
    const w = (1 - smooth(0.75, 1.0, d)) * smooth(0.15, 0.45, uz)
    c.copy(red).lerp(white, w)
    cols.push(c.r, c.g, c.b)
  }
  geo.computeVertexNormals()
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const mat = curly('#ffffff', 0.11)
  mat.vertexColors = true
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = true
  m.userData.furLen = 0.11
  g.add(m)
}

/** 머리: 달콩이와 같은 자리·크기의 둥근 머리 + 흰 이마 줄무늬 + 흰 주둥이 */
function dogHead(H) {
  const geo = new THREE.SphereGeometry(1, 128, 96)
  const P = geo.attributes.position, cols = []
  const red = new THREE.Color(D.red), white = new THREE.Color(D.white), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) {
    const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i)
    // 이마 가운데 흰 줄무늬: 미간은 좁고 정수리로 갈수록 넓어진다
    const half = 0.13 + 0.3 * smooth(0.2, 0.95, uy)
    const blaze = (1 - smooth(half - 0.06, half + 0.06, Math.abs(ux))) * smooth(-0.4, 0.0, uz + 0.6 * smooth(0.5, 0.9, uy))
    // 눈 아래부터 주둥이·턱은 흰색 (눈 둘레는 붉은 털로 남긴다)
    const low = (1 - smooth(-0.32, -0.12, uy + 0.18 * ux * ux)) * smooth(-0.1, 0.35, uz)
    const w = Math.min(1, Math.max(blaze, low))
    c.copy(red).lerp(white, w)
    cols.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const mat = curly('#ffffff', 0.1)
  mat.vertexColors = true
  const head = new THREE.Mesh(geo, mat)
  head.position.copy(HEAD.c)
  head.scale.set(HEAD.r.x, HEAD.r.y, HEAD.r.z)
  head.castShadow = head.receiveShadow = true
  head.userData.face = true
  head.userData.furLen = 0.1
  H.add(head)

  // 정수리의 복슬복슬한 곱슬 뭉치 (가운데는 흰색, 옆은 붉은색)
  const R = curly(D.red, 0.08), RL = curly(D.redLight, 0.08), W = whiteFur(0.08)
  const top = [
    [0, 4.0, 0.34, W], [-0.32, 3.95, 0.3, W], [0.32, 3.95, 0.3, W], [-0.18, 3.78, 0.28, W], [0.18, 3.8, 0.27, W],
    [-0.7, 3.78, 0.32, R], [0.7, 3.78, 0.32, RL], [-0.95, 3.55, 0.3, R], [0.95, 3.55, 0.3, R], [-0.5, 3.98, 0.27, RL], [0.52, 3.97, 0.27, R],
  ]
  for (const [x, y, r, m] of top) puffOnHead(H, x, y, r, m, -0.06)
}

/** 축 늘어진 곱슬 귀 (머리 옆 위쪽에서 어깨 쪽으로 내려온다) */
function floppyEar(H, s) {
  const R = curly(D.redDark, 0.09), RL = curly(D.red, 0.09)
  const g = new THREE.Group()
  // 귀 뿌리
  const root = sphere(g, 0.34, R, [s * 1.18, 3.4, -0.05], [1, 0.9, 0.9], 32)
  root.userData.ear = true
  // 귀 날개: 길쭉하고 납작한 타원
  const flap = sphere(g, 0.44, R, [s * 1.46, 2.72, 0.0], [0.62, 1.5, 0.62], 40)
  flap.rotation.z = s * 0.16
  flap.userData.ear = true
  // 곱슬 뭉치를 겉에 붙여 귀 끝이 복슬복슬하게
  const curls = [
    [1.42, 3.15, 0.2, 0.22], [1.55, 2.85, 0.22, 0.22], [1.5, 2.5, 0.2, 0.23], [1.62, 2.25, 0.12, 0.2],
    [1.4, 2.15, 0.22, 0.2], [1.72, 2.6, -0.05, 0.2], [1.3, 2.45, 0.32, 0.18],
  ]
  for (const [x, y, z, r] of curls) {
    const p = sphere(g, r, x > 1.5 ? RL : R, [s * x, y, z], [1, 1, 0.85], 28)
    p.userData.ear = true
  }
  H.add(g)
}

/** 눈·코·입 (표정) */
function dogFace(H, mood) {
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const dark = gloss(D.eye)
  // 주둥이: 앞으로 톡 나온 흰 털 (코는 그 위 앞쪽)
  const W = whiteFur(0.05)
  const mz = onHead(0, 2.5, -0.32)
  const muzzle = sphere(H, 0.5, W, mz.p.clone().add(new THREE.Vector3(0, 0, 0.12)), [1.12, 0.78, 0.92])
  muzzle.userData.face = true
  for (const s of [-1, 1]) sphere(H, 0.3, W, mz.p.clone().add(new THREE.Vector3(s * 0.26, -0.08, 0.16)), [1, 0.8, 0.9])
  const front = mz.p.z + 0.12 + 0.5 * 0.92 // 주둥이 맨 앞
  // 코: 크고 반짝이는 짙은 갈색
  const nose = sphere(H, 0.18, gloss(D.nose), [0, 2.68, front - 0.02], [1.45, 1.0, 0.9])
  nose.rotation.x = -0.25
  sphere(H, 0.045, white, [-0.08, 2.75, front + 0.12], [1.4, 0.8, 0.5], 12)
  // 코에서 입으로 내려오는 짧은 선
  limb(H, gloss('#5a3a30'), [0, 2.55, front - 0.02], [0, 2.42, front - 0.06], 0.018)

  // 눈: 달콩이와 같은 자리 (안경 그림이 맞도록), 털 속에 반짝이는 동그란 눈
  for (const s of [-1, 1]) {
    const e = onHead(s * 0.52, 3.02, 0.02)
    const eye = sphere(H, 0.2, dark, e.p, [0.95, mood === 'sad' ? 0.95 : 1.05, 0.6])
    faceTo(eye, e.n)
    const hl = e.p.clone().add(e.n.clone().multiplyScalar(0.12))
    sphere(H, 0.07, white, hl.clone().add(new THREE.Vector3(-0.06, 0.08, 0)), [1, 1, 0.5], 16)
    sphere(H, 0.03, white, hl.clone().add(new THREE.Vector3(0.07, -0.07, 0)), [1, 1, 0.5], 12)
    if (mood === 'sad') {
      const br = onHead(s * 0.52, 3.3, 0.06)
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), gloss('#4a2a1c'))
      brow.position.copy(br.p)
      brow.rotation.z = Math.PI / 2 - s * 0.35
      H.add(brow)
    }
  }
  // 볼 터치
  const blushM = new THREE.MeshPhysicalMaterial({ color: '#f39a9a', roughness: 0.8, transparent: true, opacity: mood === 'sad' ? 0.35 : 0.55 })
  for (const s of [-1, 1]) {
    const b = onHead(s * 0.88, 2.72, 0.08)
    const bl = sphere(H, 0.19, blushM, b.p, [1.1, 0.62, 0.22])
    faceTo(bl, b.n)
  }
  // 입 (주둥이 아래쪽)
  const my = 2.34, mzz = front - 0.1
  if (mood === 'happy') {
    const open = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gloss('#7a2c25'))
    open.position.set(0, my + 0.04, mzz)
    open.scale.set(1.2, 0.95, 0.55)
    open.rotation.x = -0.2
    H.add(open)
    // 혀: 분홍색, 살짝 내밀고 있다
    sphere(H, 0.13, new THREE.MeshPhysicalMaterial({ color: '#ef7f8c', roughness: 0.45, clearcoat: 0.3 }), [0, my - 0.12, mzz + 0.06], [1.05, 0.75, 0.55], 24)
  } else if (mood === 'sad') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 12, 24, Math.PI), gloss('#4a2a1c'))
    arc.position.set(0, my - 0.04, mzz + 0.02)
    H.add(arc)
    const t = onHead(-0.56, 2.82, 0.08)
    sphere(H, 0.07, gloss('#7cc8ff', { transparent: true, opacity: 0.9 }), t.p, [0.9, 1.4, 0.7], 16)
  } else {
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.026, 12, 24, Math.PI), gloss('#4a2a1c'))
      arc.position.set(s * 0.085, my + 0.04, mzz + 0.02)
      arc.rotation.z = Math.PI
      H.add(arc)
    }
  }
}

/** 쮸리 몸 + 얼굴. mood: normal | happy | sad (리본은 dogBow로 따로 찍는다) */
export function dog(mood = 'normal', poseName = 'front', faceYaw = 0) {
  const pose = POSES[poseName]
  const g = new THREE.Group()
  const F = curly(D.red, 0.1), FD = curly(D.redDark, 0.1), PAW = whiteFur(0.07)

  // 꼬리: 등 뒤에서 위로 말려 올라간 복슬 꼬리
  {
    const pts = [[0.3, 0.45, -0.8, 0.26], [0.55, 0.75, -1.05, 0.26], [0.72, 1.1, -1.12, 0.25], [0.75, 1.45, -1.02, 0.24], [0.62, 1.72, -0.86, 0.22], [0.44, 1.82, -0.74, 0.2]]
    for (const [x, y, z, r] of pts) sphere(g, r, x > 0.6 ? FD : F, [x, y, z], [1, 1, 1], 28)
  }
  dogBody(g)
  // 앉은 뒷다리 (옆이 볼록한 허벅지) + 앞쪽 발
  for (const s of [-1, 1]) {
    sphere(g, 0.56, F, [s * 0.78, 0.52, 0.02], [0.72, 0.95, 1.12])
    sphere(g, 0.34, PAW, [s * 0.5, 0.18, 0.6], [1.0, 0.55, 1.3])
    for (let k = -1; k <= 1; k++) sphere(g, 0.06, gloss('#6a4a3c'), [s * 0.5 + k * 0.12, 0.2, 1.02], [1, 0.8, 0.6], 16)
  }

  // 머리
  const H = new THREE.Group()
  dogHead(H)
  for (const s of [-1, 1]) floppyEar(H, s)
  dogFace(H, mood)

  // 팔 + 조개 (달콩이와 같은 자세). 팔은 붉은 털, 손은 흰 털
  const A = new THREE.Group()
  A.position.y = 0.42
  g.add(A)
  const arms = mood === 'sad' && pose.arms === 'point' ? 'hold' : pose.arms
  const holdArm = (side) => {
    const up = A.position.y
    const sy = 2.36, py = 1.8
    const shoulder = [side * 0.52, sy - up, bodyZ(0.52, sy) + 0.06]
    const elbow = [side * 0.54, 2.02 - up, bodyZ(0.52, 2.02) + 0.14]
    const paw = [side * 0.25, py - up, bodyZ(0.24, py) + 0.26]
    limb(A, F, shoulder, elbow, 0.17)
    limb(A, F, elbow, paw, 0.16)
    sphere(A, 0.18, PAW, [paw[0], paw[1] - 0.01, paw[2] + 0.04], [1, 0.85, 0.85])
  }
  const raisedArm = (side, paw) => {
    const sh = [side * 0.68, 1.9, 0.32]
    limb(A, F, sh, paw, 0.2)
    const pw = sphere(A, 0.23, PAW, paw, [1, 1, 1])
    pw.scale.set(1, 1.05, 0.9)
    sphere(A, 0.09, new THREE.MeshPhysicalMaterial({ color: '#6a4a3c', roughness: 0.6 }), new THREE.Vector3(...paw).add(new THREE.Vector3(0, 0, 0.19)), [1, 1, 0.5], 16)
  }
  const sh = scallop()
  if (arms === 'hold') {
    holdArm(-1)
    holdArm(1)
    sh.position.set(0, 1.42, bodyZ(0, 1.84) + 0.24)
    sh.rotation.x = -0.3
  } else if (arms === 'point') {
    holdArm(-1)
    raisedArm(1, [1.72, 2.3, 0.82])
    sh.position.set(-0.1, 1.42, bodyZ(0.1, 1.84) + 0.24)
    sh.rotation.set(-0.35, 0, 0.12)
  } else if (arms === 'wave') {
    holdArm(1)
    raisedArm(-1, [-1.62, 2.55, 0.85])
    sh.position.set(0.1, 1.42, bodyZ(0.1, 1.84) + 0.24)
    sh.rotation.set(-0.35, 0, -0.12)
  } else if (arms === 'read') {
    const up = A.position.y
    const bk = book()
    const by = 1.82, bz = bodyZ(0, by) + 0.4
    bk.position.set(0, by - up, bz)
    bk.rotation.x = -0.42
    A.add(bk)
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.55, 2.34 - up, bodyZ(0.55, 2.34) + 0.05]
      const elbow = [side * 0.68, 1.95 - up, bodyZ(0.68, 1.95) + 0.14]
      const paw = [side * 0.6, by - 0.12 - up, bz + 0.1]
      limb(A, F, shoulder, elbow, 0.17)
      limb(A, F, elbow, paw, 0.16)
      sphere(A, 0.18, PAW, paw, [1, 0.9, 0.85])
    }
    sh.visible = false
  } else {
    raisedArm(-1, [-1.62, 2.78, 0.55])
    raisedArm(1, [1.62, 2.78, 0.55])
    sh.position.set(1.86, 3.02, 0.78)
    sh.rotation.set(-0.1, -0.3, -0.55)
  }
  A.add(sh)
  g.add(headPivot(H, pose))
  addFur(g, 46) // 곱슬 털은 가닥이 굵다
  g.rotation.y = faceYaw + pose.yaw
  return g
}

/** 쮸리의 상징: 목에 단 커다란 빨간 벨벳 리본 (목 아이템을 하지 않았을 때만 보인다) */
export function dogBow() {
  const g = new THREE.Group()
  const m = new THREE.MeshPhysicalMaterial({ color: D.velvet, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#e2424f'), sheenRoughness: 0.4 })
  // 양쪽 고리: 납작한 타원 두 개
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 28), m)
    loop.scale.set(1.12, 0.74, 0.34)
    loop.position.set(s * 0.42, 0.05, 0)
    loop.rotation.z = s * 0.22
    g.add(loop)
    // 고리 안쪽 주름
    const fold = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), m)
    fold.scale.set(1.1, 0.5, 0.4)
    fold.position.set(s * 0.3, 0.02, 0.1)
    g.add(fold)
  }
  // 가운데 매듭
  const knot = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.32, 0.22, 3, 0.1), m)
  knot.position.set(0, 0.02, 0.08)
  g.add(knot)
  // 아래로 늘어진 두 꼬리 (끝은 V자로 파임)
  for (const s of [-1, 1]) {
    const shp = new THREE.Shape()
    shp.moveTo(-0.12, 0)
    shp.lineTo(0.12, 0)
    shp.lineTo(0.2, -0.78)
    shp.lineTo(0.03, -0.66)
    shp.lineTo(-0.14, -0.8)
    shp.lineTo(-0.12, 0)
    const geo = new THREE.ExtrudeGeometry(shp, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 })
    const tail = new THREE.Mesh(geo, m)
    tail.position.set(s * 0.1, -0.05, 0.0)
    tail.rotation.z = s * 0.3
    tail.rotation.x = -0.12
    g.add(tail)
  }
  const y = 2.2
  g.position.set(0, y, bodyZ(0, y) + 0.16)
  g.rotation.x = -0.18
  g.traverse((o) => o.isMesh && (o.castShadow = true))
  g.userData.body = true
  return g
}
