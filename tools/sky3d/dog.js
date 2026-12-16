// 3D 쮸리: 스탠다드 푸들 (사용자의 강아지 사진을 보고 만든 오리지널 캐릭터).
// 특징: 길쭉한 다리로 꼿꼿이 앉은 자세, 긴 목, 작고 갸름한 머리, 길고 가는 주둥이,
// 눈높이에서 볼을 따라 납작하게 늘어진 귀, 동그란 머리 위 곱슬 뭉치(탑노트), 촘촘한 곱슬 털,
// 붉은 털 + 흰 무늬(이마 줄무늬·주둥이·목·가슴·발), 턱 밑의 빨간 벨벳 리본.
//
// 머리는 달콩이와 같은 "머리 좌표(HEAD)" 안에서 만들고, 목 위에 작게(0.68배) 올린다.
// 그래서 달콩이용 모자·안경을 dogPosedAccessory로 같은 방법으로 올리면 쮸리 머리에 딱 맞는다.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { addFur, book, faceTo, gloss, HEAD, limb, NECK_Y, onHead, POSES, smooth, sphere } from './otter.js'

const D = {
  red: '#8a4a2c', // 붉은 살구색 곱슬 털
  redHi: '#a2603c', // 곱슬 끝의 밝은 빛
  redDeep: '#6c381f', // 귀
  white: '#f2ece4', // 흰 무늬
  nose: '#3a2420', // 짙은 갈색 코
  eye: '#160b06',
  velvet: '#8c0f1b',
  bone: '#efd6a6', // 뼈다귀 (따뜻한 크림색)
}

/** 쮸리의 장난감 뼈다귀: 가운데 막대 + 양 끝에 동그란 혹 두 개씩. 가로 길이 약 1.1 */
export function bone() {
  const g = new THREE.Group()
  const mat = new THREE.MeshPhysicalMaterial({ color: D.bone, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: new THREE.Color('#fff6e4') })
  const shaft = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.66, 8, 20), mat)
  shaft.rotation.z = Math.PI / 2
  shaft.castShadow = true
  g.add(shaft)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), mat)
      k.position.set(sx * 0.44, sy * 0.12, 0)
      k.scale.set(1, 1, 0.92)
      k.castShadow = true
      g.add(k)
    }
  }
  return g
}

/* ---------- 촘촘한 곱슬 털 ---------- */
let CURL = null
function curlBump() {
  if (CURL) return CURL
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const x = c.getContext('2d')
  x.fillStyle = '#6e6e6e'
  x.fillRect(0, 0, 512, 512)
  let seed = 19
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 4200; i++) {
    const px = rnd() * 512, py = rnd() * 512, r = 3 + rnd() * 4.5
    const v = 160 + rnd() * 80
    x.strokeStyle = `rgb(${v},${v},${v})`
    x.lineWidth = 1.4 + rnd() * 1.2
    const a0 = rnd() * Math.PI * 2
    x.beginPath()
    x.arc(px, py, r, a0, a0 + Math.PI * (1.4 + rnd() * 0.6))
    x.stroke()
  }
  CURL = new THREE.CanvasTexture(c)
  CURL.wrapS = CURL.wrapT = THREE.RepeatWrapping
  CURL.repeat.set(6, 6)
  return CURL
}
const curly = (color, len = 0.055, sheen = '#c78a66') => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.88, sheen: 0.75, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.5, bumpMap: curlBump(), bumpScale: 1.1 })
  m.userData.fur = len
  return m
}
const whiteCurl = (len = 0.05) => curly(D.white, len, '#ffffff')

/** 둥근 덩어리 (털 재질이면 털이 씌워진다) */
function blob(g, r, mat, pos, scale = [1, 1, 1], seg = 40) {
  return sphere(g, r, mat, pos, scale, seg)
}

/* ---------- 몸 (월드 좌표: 바닥 y=0, 앞쪽 +z) ---------- */
const NECK_BASE = new THREE.Vector3(0, 2.05, 0.36) // 목 아래
const NECK_TOP = new THREE.Vector3(0, 2.78, 0.5) // 목 위 (머리가 달리는 곳)
const SHOULDER_Y = 1.62
const HEAD_SCALE = 0.68

/** 쮸리의 머리 묶음: 목 위에 작게 올리고, 자세에 따라 고개를 돌린다 */
function dogHeadPivot(inner, pose) {
  const pivot = new THREE.Group()
  pivot.position.copy(NECK_TOP)
  pivot.scale.setScalar(HEAD_SCALE)
  // 머리 좌표의 목 자리(달콩이와 같은 (0, 2.05, 0.05))를 목 위에 맞춘다
  inner.position.set(0, -2.05 + 0.1, -0.05)
  pivot.add(inner)
  pivot.rotation.set(pose.head[0], pose.head[1], pose.head[2], 'YXZ')
  return pivot
}

/** 가슴·몸통: 꼿꼿이 앉은 날씬한 몸. 가슴 앞은 흰 털 */
function torso(g) {
  const geo = new THREE.SphereGeometry(1, 128, 96)
  const P = geo.attributes.position, cols = []
  const red = new THREE.Color(D.red), white = new THREE.Color(D.white), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) {
    const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i)
    // 가슴 앞쪽 가운데 흰 털 (위쪽 넓게, 아래로 좁게)
    const half = 0.28 + 0.22 * smooth(-0.4, 0.8, uy)
    const w = (1 - smooth(half - 0.08, half + 0.08, Math.abs(ux))) * smooth(0.1, 0.5, uz) * smooth(-0.85, -0.3, uy)
    c.copy(red).lerp(white, w)
    cols.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const mat = curly('#ffffff', 0.06)
  mat.vertexColors = true
  const m = new THREE.Mesh(geo, mat)
  m.position.set(0, 1.25, -0.05)
  m.scale.set(0.6, 0.86, 0.66)
  m.rotation.x = -0.32 // 가슴이 앞으로, 엉덩이는 뒤로
  m.castShadow = m.receiveShadow = true
  m.userData.furLen = 0.06
  g.add(m)
}

/** 긴 목: 가슴에서 머리까지 이어지는 부드러운 기둥 (앞쪽은 흰 털) */
function neck(g) {
  const prof = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    prof.push(new THREE.Vector2(0.4 - 0.12 * smooth(0, 1, t), t))
  }
  const geo = new THREE.LatheGeometry(prof, 48)
  const P = geo.attributes.position, cols = []
  const red = new THREE.Color(D.red), white = new THREE.Color(D.white), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i)
    const a = Math.atan2(x, z) // 0 = 앞
    const w = 1 - smooth(0.7, 1.1, Math.abs(a))
    c.copy(red).lerp(white, w)
    cols.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const mat = curly('#ffffff', 0.055)
  mat.vertexColors = true
  const m = new THREE.Mesh(geo, mat)
  const dir = NECK_TOP.clone().sub(NECK_BASE)
  m.position.copy(NECK_BASE).add(new THREE.Vector3(0, -0.2, -0.04))
  m.scale.set(1, dir.length() + 0.35, 0.92)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
  m.castShadow = m.receiveShadow = true
  g.add(m)
}

/** 앞다리: 어깨에서 바닥까지 곧게 뻗은 긴 다리 + 흰 발 (to = 발 위치) */
function frontLeg(g, side, to = null) {
  const F = curly(D.red, 0.05), W = whiteCurl(0.045)
  const sh = new THREE.Vector3(side * 0.3, SHOULDER_Y, 0.42)
  const paw = to ? new THREE.Vector3(...to) : new THREE.Vector3(side * 0.27, 0.13, 0.66)
  // 어깨 근육 (위쪽은 조금 두툼하게)
  blob(g, 0.24, F, sh.clone().add(new THREE.Vector3(side * 0.02, 0.06, -0.06)), [1, 1.2, 1])
  if (to) {
    // 든 다리: 팔꿈치를 살짝 굽힌다
    const elbow = sh.clone().lerp(paw, 0.5).add(new THREE.Vector3(0, -0.14, 0.08))
    limb(g, F, sh.toArray(), elbow.toArray(), 0.155)
    limb(g, F, elbow.toArray(), paw.toArray(), 0.14)
    blob(g, 0.17, W, paw, [1, 1, 0.9], 28)
    blob(g, 0.075, new THREE.MeshPhysicalMaterial({ color: '#5a3a30', roughness: 0.6 }), paw.clone().add(new THREE.Vector3(0, 0, 0.15)), [1, 1, 0.5], 16)
  } else {
    // 서 있는 다리: 아래 1/3은 흰 양말
    const knee = sh.clone().lerp(paw, 0.62)
    limb(g, F, sh.toArray(), knee.toArray(), 0.15)
    limb(g, W, knee.toArray(), paw.clone().add(new THREE.Vector3(0, 0.06, 0)).toArray(), 0.135)
    blob(g, 0.17, W, paw, [1, 0.6, 1.45], 28)
  }
}

/** 뒷다리: 엉덩이 옆의 볼록한 허벅지 + 앞으로 놓인 긴 발 */
function hindLegs(g) {
  const F = curly(D.red, 0.06), W = whiteCurl(0.045)
  for (const s of [-1, 1]) {
    blob(g, 0.5, F, [s * 0.44, 0.52, -0.32], [0.62, 0.95, 1.25])
    blob(g, 0.16, W, [s * 0.5, 0.1, 0.3], [1, 0.62, 1.9], 28)
  }
}

/** 꼬리: 엉덩이 뒤에서 위로 선 꼬리 + 끝의 동그란 곱슬 방울 */
function tail(g) {
  const F = curly(D.red, 0.05)
  const pts = [[0, 0.72, -0.82, 0.13], [0.05, 0.98, -0.98, 0.12], [0.1, 1.24, -1.06, 0.11]]
  for (let i = 0; i < pts.length - 1; i++) limb(g, F, pts[i].slice(0, 3), pts[i + 1].slice(0, 3), pts[i][3])
  blob(g, 0.27, curly(D.redHi, 0.06), [0.13, 1.46, -1.1], [1, 1.05, 1])
}

/* ---------- 머리 (달콩이와 같은 머리 좌표 HEAD 안에서 만든다) ---------- */
function skull(H) {
  const geo = new THREE.SphereGeometry(1, 128, 96)
  const P = geo.attributes.position, cols = []
  const red = new THREE.Color(D.red), white = new THREE.Color(D.white), c = new THREE.Color()
  for (let i = 0; i < P.count; i++) {
    const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i)
    // 미간은 좁고 위로 갈수록 넓어지는 흰 줄무늬
    const half = 0.12 + 0.26 * smooth(0.15, 0.9, uy)
    const blaze = (1 - smooth(half - 0.05, half + 0.05, Math.abs(ux))) * smooth(-0.45, 0.05, uz + 0.6 * smooth(0.45, 0.9, uy))
    // 볼 아래·턱은 흰색 (눈 둘레는 붉은 털)
    const low = (1 - smooth(-0.42, -0.2, uy + 0.25 * ux * ux)) * smooth(-0.2, 0.3, uz)
    c.copy(red).lerp(white, Math.min(1, Math.max(blaze, low)))
    cols.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const mat = curly('#ffffff', 0.07)
  mat.vertexColors = true
  const m = new THREE.Mesh(geo, mat)
  m.position.copy(HEAD.c)
  // 갸름한 푸들 머리: 옆은 조금 좁게 (모자는 탑노트 위에 얹힌다)
  m.scale.set(HEAD.r.x * 0.9, HEAD.r.y, HEAD.r.z * 0.95)
  m.castShadow = m.receiveShadow = true
  m.userData.face = true
  m.userData.furLen = 0.07
  H.add(m)
}

/** 탑노트: 정수리의 동그랗고 풍성한 곱슬 뭉치 (가운데는 흰색) */
function topknot(H) {
  const R = curly(D.red, 0.07), RH = curly(D.redHi, 0.07), W = whiteCurl(0.07)
  const list = [
    [0, 4.02, 0.4, W], [-0.36, 3.96, 0.36, W], [0.36, 3.96, 0.36, W], [0, 3.76, 0.34, W],
    [-0.72, 3.82, 0.36, R], [0.72, 3.82, 0.36, RH], [-0.5, 4.06, 0.32, RH], [0.52, 4.06, 0.32, R],
    [-0.98, 3.5, 0.3, R], [0.98, 3.5, 0.3, R], [0, 4.14, 0.3, W],
  ]
  for (const [x, y, r, m] of list) {
    const p = onHead(x, y, -0.1)
    const s = blob(H, r, m, p.p, [1, 0.92, 0.9], 32)
    faceTo(s, p.n)
  }
}

/** 푸들 귀: 눈높이에서 볼을 따라 납작하게 길게 늘어진다 (끝은 곱슬곱슬) */
function poodleEar(H, s) {
  const R = curly(D.redDeep, 0.07), RH = curly(D.red, 0.07)
  const g = new THREE.Group()
  const root = blob(g, 0.3, R, [s * 1.12, 3.08, -0.05], [0.8, 1, 0.9], 28)
  root.userData.ear = true
  const flap = blob(g, 0.48, R, [s * 1.28, 2.28, 0.02], [0.56, 1.78, 0.74], 40)
  flap.rotation.z = s * 0.06
  flap.userData.ear = true
  const curls = [
    [1.3, 2.85, 0.24, 0.2], [1.38, 2.5, 0.22, 0.21], [1.36, 2.12, 0.2, 0.22], [1.3, 1.72, 0.12, 0.22],
    [1.42, 1.9, -0.12, 0.2], [1.44, 2.35, -0.14, 0.2], [1.2, 1.55, 0.18, 0.19], [1.1, 2.0, 0.32, 0.17],
  ]
  for (const [x, y, z, r] of curls) {
    const p = blob(g, r * 0.8, y < 2.0 ? RH : R, [s * (x - 0.04), y, z * 0.8], [1, 1, 0.85], 24)
    p.userData.ear = true
  }
  H.add(g)
}

/** 길고 가는 주둥이 + 코 + 입 (표정) */
function muzzleAndFace(H, mood) {
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  const W = whiteCurl(0.035)
  // 주둥이: 앞으로 길게 뻗고 끝으로 갈수록 살짝 가늘어진다
  const base = new THREE.Vector3(0, 2.5, 0.95)
  const tip = new THREE.Vector3(0, 2.42, 2.02)
  const mz = blob(H, 0.5, W, base.clone().lerp(tip, 0.45), [0.78, 0.66, 1.25])
  mz.userData.face = true
  blob(H, 0.34, W, tip.clone().add(new THREE.Vector3(0, 0.01, -0.16)), [0.95, 0.85, 0.95])
  // 아래턱
  blob(H, 0.3, W, base.clone().lerp(tip, 0.55).add(new THREE.Vector3(0, -0.24, -0.06)), [0.85, 0.55, 1.4])
  // 코: 주둥이 끝의 둥근 코
  const nose = blob(H, 0.15, gloss(D.nose), tip.clone().add(new THREE.Vector3(0, 0.12, 0.08)), [1.35, 0.95, 0.9])
  nose.rotation.x = -0.3
  blob(H, 0.04, white, tip.clone().add(new THREE.Vector3(-0.07, 0.2, 0.18)), [1.4, 0.8, 0.5], 12)

  // 눈: 달콩이와 같은 자리 (안경이 맞도록), 살짝 아몬드 모양
  for (const s of [-1, 1]) {
    const e = onHead(s * 0.5, 3.02, 0.0)
    const eye = blob(H, 0.19, gloss(D.eye), e.p, [1.02, mood === 'sad' ? 0.88 : 1.0, 0.6])
    faceTo(eye, e.n)
    const hl = e.p.clone().add(e.n.clone().multiplyScalar(0.11))
    blob(H, 0.06, white, hl.clone().add(new THREE.Vector3(-0.05, 0.06, 0)), [1, 1, 0.5], 16)
    blob(H, 0.026, white, hl.clone().add(new THREE.Vector3(0.06, -0.06, 0)), [1, 1, 0.5], 12)
    if (mood === 'sad') {
      const br = onHead(s * 0.5, 3.28, 0.1)
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 4, 8), gloss('#4a2a1c'))
      brow.position.copy(br.p)
      brow.rotation.z = Math.PI / 2 - s * 0.35
      H.add(brow)
    }
  }
  // 볼 터치 (아주 옅게)
  const blushM = new THREE.MeshPhysicalMaterial({ color: '#f09a96', roughness: 0.8, transparent: true, opacity: mood === 'sad' ? 0.3 : 0.45 })
  for (const s of [-1, 1]) {
    const b = onHead(s * 0.82, 2.66, 0.06)
    const bl = blob(H, 0.17, blushM, b.p, [1.1, 0.6, 0.22])
    faceTo(bl, b.n)
  }
  // 입: 주둥이 아래쪽 앞
  const mouth = tip.clone().add(new THREE.Vector3(0, -0.2, -0.08))
  const lineM = gloss('#4a2a22')
  if (mood === 'happy') {
    const open = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gloss('#7a2c25'))
    open.position.copy(mouth).add(new THREE.Vector3(0, 0.02, 0.02))
    open.scale.set(1.1, 0.9, 0.7)
    open.rotation.x = -0.5
    H.add(open)
    blob(H, 0.11, new THREE.MeshPhysicalMaterial({ color: '#ef7f8c', roughness: 0.45, clearcoat: 0.3 }), mouth.clone().add(new THREE.Vector3(0, -0.1, 0.06)), [1, 0.7, 0.6], 24)
  } else if (mood === 'sad') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 12, 24, Math.PI), lineM)
    arc.position.copy(mouth).add(new THREE.Vector3(0, -0.03, 0.08))
    H.add(arc)
    const t = onHead(-0.54, 2.8, 0.1)
    blob(H, 0.065, gloss('#7cc8ff', { transparent: true, opacity: 0.9 }), t.p, [0.9, 1.4, 0.7], 16)
  } else {
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 12, 24, Math.PI), lineM)
      arc.position.copy(mouth).add(new THREE.Vector3(s * 0.07, 0.03, 0.09))
      arc.rotation.z = Math.PI
      H.add(arc)
    }
  }
}

/* ---------- 쮸리 ---------- */
/** 뼈다귀를 입에 무는 자세 */
const BITE_POSES = new Set(['shop'])

/** 쮸리 몸 + 얼굴. mood: normal | happy | sad (리본은 dogBow로 따로 찍는다) */
export function dog(mood = 'normal', poseName = 'front', faceYaw = 0) {
  const pose = POSES[poseName]
  const g = new THREE.Group()
  tail(g)
  hindLegs(g)
  torso(g)
  neck(g)

  // 앞다리 + 뼈다귀 (자세마다 다르게). 뼈다귀는 앞발 앞 바닥에 가로로 눕혀 둔다
  const arms = mood === 'sad' && pose.arms === 'point' ? 'hold' : pose.arms
  const sh = bone()
  sh.scale.setScalar(1.05)
  const shellOnGround = () => {
    sh.position.set(0, 0.2, 1.18)
    sh.rotation.set(-1.25, 0, 0.08)
  }
  if (arms === 'hold') {
    frontLeg(g, -1)
    frontLeg(g, 1)
    shellOnGround()
  } else if (arms === 'point') {
    // 오른쪽(보는 사람 기준)을 앞발로 가리키며 설명
    frontLeg(g, -1)
    frontLeg(g, 1, [1.22, 1.92, 1.0])
    shellOnGround()
  } else if (arms === 'wave') {
    // 한 발을 높이 들고 흔들기
    frontLeg(g, 1)
    frontLeg(g, -1, [-1.02, 2.4, 0.86])
    shellOnGround()
  } else if (arms === 'read') {
    // 두 앞발로 책을 펼쳐 들고 공부 중
    const by = 1.42, bz = 1.18
    const bk = book()
    bk.position.set(0, by, bz)
    bk.rotation.x = -0.5
    g.add(bk)
    frontLeg(g, -1, [-0.5, by - 0.1, bz + 0.06])
    frontLeg(g, 1, [0.5, by - 0.1, bz + 0.06])
    sh.visible = false
  } else {
    // 만세! 두 앞발을 높이 들고 (뒷다리로 앉아서 조르는 자세) 두 발로 뼈다귀를 번쩍
    frontLeg(g, -1, [-0.74, 2.62, 0.72])
    frontLeg(g, 1, [0.74, 2.62, 0.72])
    sh.position.set(0, 2.5, 0.9)
    sh.scale.setScalar(1.25)
    sh.rotation.set(0, 0, 0)
  }

  // 머리
  const H = new THREE.Group()
  skull(H)
  topknot(H)
  for (const s of [-1, 1]) poodleEar(H, s)
  muzzleAndFace(H, mood)
  // 상점 자세: 뼈다귀를 입에 가로로 꼭 물고 뽐내기 (머리 좌표 안에 넣어서 고개와 함께 움직인다)
  if (BITE_POSES.has(poseName)) {
    sh.position.set(0, 2.1, 1.98)
    sh.rotation.set(0, 0, 0.06)
    sh.scale.setScalar(1.4)
    H.add(sh)
  } else g.add(sh)
  g.add(dogHeadPivot(H, pose))

  addFur(g, 58)
  g.rotation.y = faceYaw + pose.yaw
  return g
}

/* ---------- 쮸리에게 꾸미기 아이템 씌우기 ---------- */
// 달콩이 목 아이템의 기준점 (몸 가운데 목 높이) → 쮸리 목 앞으로 옮기고 크기를 줄인다
const NECK_MAP = { from: new THREE.Vector3(0, NECK_Y, 0), to: new THREE.Vector3(0, 2.22, 0.34), scale: 0.6 }

/** 꾸미기 아이템을 쮸리의 그 자세 머리(또는 목)에 맞춘다 */
export function dogPosedAccessory(item, poseName = 'front', faceYaw = 0) {
  const pose = POSES[poseName]
  const g = new THREE.Group()
  if (item.userData.body) {
    const P = new THREE.Group()
    P.position.copy(NECK_MAP.to)
    P.scale.setScalar(NECK_MAP.scale)
    const C = new THREE.Group()
    C.position.copy(NECK_MAP.from).negate()
    C.add(item)
    P.add(C)
    g.add(P)
  } else {
    const H = new THREE.Group()
    H.add(item)
    g.add(dogHeadPivot(H, pose))
  }
  g.rotation.y = faceYaw + pose.yaw
  return g
}

/** 쮸리의 상징: 턱 밑의 커다란 빨간 벨벳 리본 (목 아이템을 하지 않았을 때만 보인다) */
export function dogBow() {
  const g = new THREE.Group()
  const m = new THREE.MeshPhysicalMaterial({ color: D.velvet, roughness: 0.92, sheen: 1, sheenColor: new THREE.Color('#e2424f'), sheenRoughness: 0.4 })
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 28), m)
    loop.scale.set(1.12, 0.74, 0.34)
    loop.position.set(s * 0.42, 0.05, 0)
    loop.rotation.z = s * 0.22
    g.add(loop)
    const fold = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), m)
    fold.scale.set(1.1, 0.5, 0.4)
    fold.position.set(s * 0.3, 0.02, 0.1)
    g.add(fold)
  }
  const knot = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.32, 0.22, 3, 0.1), m)
  knot.position.set(0, 0.02, 0.08)
  g.add(knot)
  for (const s of [-1, 1]) {
    const shp = new THREE.Shape()
    shp.moveTo(-0.12, 0)
    shp.lineTo(0.12, 0)
    shp.lineTo(0.2, -0.78)
    shp.lineTo(0.03, -0.66)
    shp.lineTo(-0.14, -0.8)
    shp.lineTo(-0.12, 0)
    const geo = new THREE.ExtrudeGeometry(shp, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 })
    const t = new THREE.Mesh(geo, m)
    t.position.set(s * 0.1, -0.05, 0.0)
    t.rotation.z = s * 0.3
    t.rotation.x = -0.12
    g.add(t)
  }
  // 목 앞, 턱 바로 밑
  g.position.set(0, 2.28, 0.86)
  g.scale.setScalar(0.72)
  g.rotation.x = -0.3
  g.traverse((o) => o.isMesh && (o.castShadow = true))
  g.userData.body = true
  return g
}
