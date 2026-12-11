// 3D 달콩이 (조개를 든 아기 수달) + 꾸미기 아이템 + 배경. 모두 오리지널 모양.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const C = {
  fur: '#8a5a3b',
  furDark: '#74472c',
  furLight: '#a86f48',
  cream: '#f6e0c6',
  dark: '#2e1c12',
  pink: '#ff9a8b',
  shell: '#f58fab',
}

const fur = (color) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, sheen: 0.55, sheenColor: new THREE.Color('#c08a64'), sheenRoughness: 0.5 })
const creamM = () =>
  new THREE.MeshPhysicalMaterial({ color: C.cream, roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#fff4e6'), sheenRoughness: 0.5 })
const gloss = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, ...extra })

const HEAD = { c: new THREE.Vector3(0, 2.86, 0.05), r: new THREE.Vector3(1.38, 1.2, 1.24) }
const TOPY = HEAD.c.y + HEAD.r.y

/** 머리 겉면의 한 점(x, y 위치)과 그 방향 */
export function onHead(x, y, lift = 0) {
  const dx = x / HEAD.r.x
  const dy = (y - HEAD.c.y) / HEAD.r.y
  const dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))
  const p = new THREE.Vector3(x, y, HEAD.c.z + dz * HEAD.r.z)
  const n = new THREE.Vector3(dx / HEAD.r.x, dy / HEAD.r.y, dz / HEAD.r.z).normalize()
  return { p: p.add(n.clone().multiplyScalar(lift)), n }
}
function faceTo(mesh, n) {
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
}

function sphere(g, r, mat, pos, scale = [1, 1, 1], seg = 48) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat)
  m.position.copy(pos instanceof THREE.Vector3 ? pos : new THREE.Vector3(...pos))
  m.scale.set(...scale)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}

function scallop() {
  const g = new THREE.Group()
  const s = new THREE.Shape()
  const R = 0.5
  s.moveTo(0, -0.08)
  const n = 7
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (0.12 + (0.76 * i) / n)
    const a2 = Math.PI * (0.12 + (0.76 * (i + 0.5)) / n)
    const p = [Math.cos(a) * R, Math.sin(a) * R]
    if (i === 0) s.lineTo(...p)
    else s.quadraticCurveTo(Math.cos(a - (0.38 * Math.PI) / n) * R * 1.12, Math.sin(a - (0.38 * Math.PI) / n) * R * 1.12, ...p)
    void a2
  }
  s.lineTo(0, -0.08)
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 16 })
  geo.translate(0, -0.18, 0)
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: C.shell, roughness: 0.35, clearcoat: 0.6, sheen: 0.4, sheenColor: new THREE.Color('#ffd6e2') }))
  m.castShadow = true
  g.add(m)
  const rib = new THREE.MeshPhysicalMaterial({ color: '#ffc3d3', roughness: 0.4 })
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.2 + (0.6 * i) / 5)
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.34, 4, 8), rib)
    c.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2 - 0.18, 0.14)
    c.rotation.z = a - Math.PI / 2
    g.add(c)
  }
  const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.1, 0.12, 2, 0.04), m.material)
  hinge.position.set(0, -0.27, 0.06)
  g.add(hinge)
  return g
}

/**
 * 화면마다 어울리는 자세.
 * yaw: 몸을 돌리는 정도(+ = 보는 사람 기준 오른쪽), head: 고개 [끄덕(x), 돌리기(y), 갸웃(z)]
 */
export const POSES = {
  front: { yaw: 0, head: [0, 0, 0], arms: 'hold' }, // 홈·마이: 정면을 보고 인사
  point: { yaw: 0.6, head: [0.05, -0.3, 0.05], arms: 'point' }, // 학습·코치: 오른쪽을 가리키며 설명
  shop: { yaw: -0.12, head: [0.02, 0.1, 0.17], arms: 'wave' }, // 상점: 고개 갸웃 + 손 흔들며 뽐내기
  cheer: { yaw: 0, head: [-0.1, 0, 0], arms: 'cheer' }, // 결과: 만세
}
const NECK = new THREE.Vector3(0, 2.05, 0.05)
function headPivot(inner, pose) {
  const pivot = new THREE.Group()
  pivot.position.copy(NECK)
  inner.position.copy(NECK).negate()
  pivot.add(inner)
  pivot.rotation.set(pose.head[0], pose.head[1], pose.head[2], 'YXZ')
  return pivot
}
function limb(g, mat, a, b, r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const d = B.clone().sub(A)
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, d.length() - r), 8, 24), mat)
  m.position.copy(A).add(B).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  m.castShadow = m.receiveShadow = true
  g.add(m)
}
/** 꾸미기 아이템을 그 자세의 머리 위치에 맞춘다 */
export function posedAccessory(item, poseName = 'front', faceYaw = 0) {
  const pose = POSES[poseName]
  const g = new THREE.Group()
  const H = new THREE.Group()
  H.add(item)
  g.add(headPivot(H, pose))
  g.rotation.y = faceYaw + pose.yaw
  return g
}

/** 달콩이 몸 + 얼굴. mood: normal | happy | sad */
export function otter(mood = 'normal', poseName = 'front', faceYaw = 0) {
  const pose = POSES[poseName]
  const g = new THREE.Group()
  const F = fur(C.fur), FD = fur(C.furDark), FL = fur(C.furLight), CR = creamM()
  const dark = gloss(C.dark)
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' })

  // 꼬리 (뒤쪽, 오른쪽으로 말림)
  const tail = [[0.55, 0.42, -0.75, 0.42], [0.95, 0.3, -0.85, 0.34], [1.3, 0.22, -0.7, 0.26], [1.52, 0.18, -0.45, 0.19]]
  for (const [x, y, z, r] of tail) sphere(g, r, FD, [x, y, z], [1, 0.85, 1])
  // 몸 (배 아래가 통통한 서양배 모양)
  sphere(g, 1.0, F, [0, 1.32, -0.02], [1.0, 1.08, 0.92])
  sphere(g, 0.98, F, [0, 0.86, 0], [1.1, 0.78, 0.98])
  sphere(g, 0.82, CR, [0, 1.08, 0.42], [0.92, 1.15, 0.62])
  // 발 + 발바닥 점
  for (const s of [-1, 1]) {
    sphere(g, 0.34, FL, [s * 0.5, 0.18, 0.55], [1.0, 0.55, 1.32])
    for (let k = -1; k <= 1; k++) sphere(g, 0.06, fur('#5e3a24'), [s * 0.5 + k * 0.12, 0.2, 0.98], [1, 0.8, 0.6], 16)
  }
  // 머리 (목을 중심으로 돌릴 수 있게 따로 묶음)
  const H = new THREE.Group()
  sphere(H, 1, F, HEAD.c, [HEAD.r.x, HEAD.r.y, HEAD.r.z], 64)
  // 정수리 털 뭉치
  sphere(H, 0.16, F, [0.05, TOPY - 0.02, 0.2], [1, 1.3, 1])
  sphere(H, 0.12, F, [-0.12, TOPY - 0.04, 0.25], [1, 1.2, 1])
  // 귀
  for (const s of [-1, 1]) {
    const e = onHead(s * 1.02, 3.62, -0.1)
    const ear = sphere(H, 0.34, FD, e.p, [1, 0.9, 0.55])
    faceTo(ear, e.n)
    const inner = sphere(H, 0.17, fur('#e5a184'), e.p.clone().add(e.n.clone().multiplyScalar(0.1)), [1, 0.9, 0.4])
    faceTo(inner, e.n)
  }
  // 얼굴 아래 크림색: 볼 두 개 + 턱
  for (const s of [-1, 1]) {
    const ch = onHead(s * 0.34, 2.5, -0.22)
    sphere(H, 0.44, CR, ch.p, [1.05, 0.82, 0.78])
    // 수염 점
    for (let k = 0; k < 3; k++) {
      const w = onHead(s * (0.38 + k * 0.1), 2.58 - (k % 2) * 0.08, 0.16)
      sphere(H, 0.025, fur('#6b4a35'), w.p, [1, 1, 1], 12)
    }
  }
  sphere(H, 0.36, CR, onHead(0, 2.34, -0.2).p, [1.1, 0.8, 0.85])
  // 코 (반짝이는 둥근 세모)
  const nz = onHead(0, 2.7, 0.08)
  const nose = sphere(H, 0.17, dark, nz.p, [1.35, 0.92, 0.85])
  faceTo(nose, nz.n)
  sphere(H, 0.04, white, nz.p.clone().add(new THREE.Vector3(-0.07, 0.05, 0.13)), [1.4, 0.8, 0.5], 12)
  // 볼 터치
  const blushM = new THREE.MeshPhysicalMaterial({ color: C.pink, roughness: 0.8, transparent: true, opacity: mood === 'sad' ? 0.45 : 0.75 })
  for (const s of [-1, 1]) {
    const b = onHead(s * 0.84, 2.7, 0.0)
    const bl = sphere(H, 0.2, blushM, b.p, [1.1, 0.62, 0.22])
    faceTo(bl, b.n)
  }
  // 눈
  for (const s of [-1, 1]) {
    const e = onHead(s * 0.5, 3.0, -0.02)
    if (mood === 'happy') {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 16, 32, Math.PI), dark)
      arc.position.copy(e.p).add(e.n.clone().multiplyScalar(0.04))
      faceTo(arc, e.n)
      H.add(arc)
    } else {
      const eye = sphere(H, 0.17, gloss('#1d120b'), e.p, [0.86, mood === 'sad' ? 1.0 : 1.12, 0.6])
      faceTo(eye, e.n)
      const hl = e.p.clone().add(e.n.clone().multiplyScalar(0.1))
      sphere(H, 0.055, white, hl.clone().add(new THREE.Vector3(-0.05, 0.07, 0)), [1, 1, 0.5], 16)
      sphere(H, 0.026, white, hl.clone().add(new THREE.Vector3(0.05, -0.06, 0)), [1, 1, 0.5], 12)
    }
    if (mood === 'sad') {
      const br = onHead(s * 0.54, 3.27, 0.02)
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), dark)
      brow.position.copy(br.p)
      brow.rotation.z = Math.PI / 2 + s * 0.35
      H.add(brow)
    }
  }
  // 입
  const m = onHead(0, 2.52, 0.04)
  if (mood === 'happy') {
    const open = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gloss('#5a2418'))
    open.position.copy(m.p)
    open.scale.set(1.2, 1, 0.5)
    open.rotation.x = -0.25
    H.add(open)
    sphere(H, 0.07, new THREE.MeshPhysicalMaterial({ color: '#ff7b86', roughness: 0.5 }), m.p.clone().add(new THREE.Vector3(0, -0.07, 0.03)), [1.3, 0.7, 0.6], 16)
  } else if (mood === 'sad') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 24, Math.PI), dark)
    arc.position.copy(m.p).add(new THREE.Vector3(0, -0.08, 0))
    faceTo(arc, m.n)
    H.add(arc)
    // 눈물
    const t = onHead(-0.56, 2.8, 0.06)
    sphere(H, 0.07, gloss('#7cc8ff', { transparent: true, opacity: 0.9 }), t.p, [0.9, 1.4, 0.7], 16)
  } else {
    for (const s of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 12, 24, Math.PI), dark)
      arc.position.copy(m.p).add(new THREE.Vector3(s * 0.085, 0, 0))
      arc.rotation.z = Math.PI
      faceTo(arc, m.n)
      arc.rotateZ(Math.PI)
      H.add(arc)
    }
  }
  // 팔 + 조개 (자세에 따라 다르게)
  const arms = mood === 'sad' && pose.arms === 'point' ? 'hold' : pose.arms
  const holdArm = (side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.42, 8, 24), F)
    arm.position.set(side * 0.5, 1.6, 0.72)
    arm.rotation.set(1.0, 0, side * 0.85)
    arm.castShadow = true
    g.add(arm)
    sphere(g, 0.2, FL, [side * 0.27, 1.5, 1.05], [1, 0.85, 0.9])
  }
  const raisedArm = (side, paw) => {
    const sh = [side * 0.68, 1.9, 0.32]
    limb(g, F, sh, paw, 0.2)
    const pw = sphere(g, 0.22, FL, paw, [1, 1, 1])
    pw.scale.set(1, 1.05, 0.9)
  }
  const sh = scallop()
  if (arms === 'hold') {
    holdArm(-1)
    holdArm(1)
    sh.position.set(0, 1.62, 1.08)
    sh.rotation.x = -0.35
  } else if (arms === 'point') {
    // 오른쪽(보는 사람 기준)을 가리키며 설명하는 손 + 다른 손은 조개
    holdArm(-1)
    raisedArm(1, [1.72, 2.3, 0.82])
    sh.position.set(-0.1, 1.62, 1.08)
    sh.rotation.set(-0.35, 0, 0.12)
  } else if (arms === 'wave') {
    // 한 손 흔들기 + 다른 손은 조개
    holdArm(1)
    raisedArm(-1, [-1.62, 2.55, 0.85])
    sh.position.set(0.1, 1.62, 1.08)
    sh.rotation.set(-0.35, 0, -0.12)
  } else {
    // 만세! 조개를 높이 든다
    raisedArm(-1, [-1.62, 2.78, 0.55])
    raisedArm(1, [1.62, 2.78, 0.55])
    sh.position.set(1.86, 3.02, 0.78)
    sh.rotation.set(-0.1, -0.3, -0.55)
  }
  g.add(sh)
  g.add(headPivot(H, pose))
  g.rotation.y = faceYaw + pose.yaw
  return g
}

/* ---------------- 꾸미기 아이템 ---------------- */
function flowerPin() {
  const g = new THREE.Group()
  const petal = new THREE.MeshPhysicalMaterial({ color: '#ffe07a', roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color('#fff6c8') })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    sphere(g, 0.17, petal, [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0], [1, 1, 0.42], 24)
  }
  sphere(g, 0.12, gloss('#f28c28'), [0, 0, 0.06], [1, 1, 0.6], 24)
  const e = onHead(-0.8, 3.66, 0.05)
  g.position.copy(e.p)
  g.scale.setScalar(1.35)
  faceTo(g, e.n)
  return g
}
function ribbon() {
  const g = new THREE.Group()
  const m = new THREE.MeshPhysicalMaterial({ color: '#ff8fb4', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffd0e0') })
  for (const s of [-1, 1]) {
    const lobe = sphere(g, 0.26, m, [s * 0.27, 0, 0], [1.25, 0.85, 0.45], 32)
    lobe.rotation.z = s * 0.25
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 12), m)
    tail.position.set(s * 0.1, -0.22, 0)
    tail.rotation.z = s * 0.5
    g.add(tail)
  }
  sphere(g, 0.12, gloss('#e0527f'), [0, 0, 0.05], [1, 1, 0.8], 24)
  const e = onHead(0.8, 3.68, 0.08)
  g.position.copy(e.p)
  faceTo(g, e.n)
  g.rotateZ(-0.35)
  return g
}
function cap() {
  const g = new THREE.Group()
  const blue = new THREE.MeshPhysicalMaterial({ color: '#2a66c4', roughness: 0.6, sheen: 0.15, sheenColor: new THREE.Color('#7fb3f5'), side: THREE.DoubleSide })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.36), blue)
  dome.scale.set(HEAD.r.x * 1.025, HEAD.r.y * 1.03, HEAD.r.z * 1.03)
  dome.position.copy(HEAD.c).add(new THREE.Vector3(0, 0.0, -0.02))
  dome.rotation.x = -0.22
  dome.castShadow = true
  g.add(dome)
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 12, 96), gloss('#1f4f99', { roughness: 0.5, clearcoat: 0.2 }))
  band.scale.set(HEAD.r.x * 1.03 * Math.sin(Math.PI * 0.36), HEAD.r.z * 1.04 * Math.sin(Math.PI * 0.36), 1)
  band.rotation.x = Math.PI / 2 - 0.22
  band.position.copy(HEAD.c).add(new THREE.Vector3(0, HEAD.r.y * Math.cos(Math.PI * 0.36) * 1.0, 0.1))
  g.add(band)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.07, 64, 1, false, -Math.PI * 0.22, Math.PI * 0.44), gloss('#2f6db5', { roughness: 0.45, clearcoat: 0.3 }))
  brim.position.set(0, HEAD.c.y + 0.62, HEAD.c.z - 0.05)
  brim.rotation.x = -0.08
  brim.castShadow = true
  g.add(brim)
  sphere(g, 0.1, blue, [0, TOPY + 0.06, -0.18], [1, 0.6, 1], 16)
  return g
}
function gradCap() {
  const g = new THREE.Group()
  const black = gloss('#2b2f3a', { roughness: 0.45, clearcoat: 0.3 })
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.4, 48), black)
  base.position.set(0, TOPY - 0.12, -0.05)
  base.rotation.x = -0.18
  g.add(base)
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.1, 1.9, 2, 0.04), black)
  board.position.set(0, TOPY + 0.1, -0.08)
  board.rotation.set(-0.18, Math.PI / 4, 0)
  g.add(board)
  const gold = gloss('#ffc531', { metalness: 0.3, roughness: 0.3 })
  sphere(g, 0.07, gold, [0, TOPY + 0.18, -0.08], [1, 0.6, 1], 16)
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), gold)
  cord.position.set(0.48, TOPY + 0.15, 0.2)
  cord.rotation.set(0, 0, Math.PI / 2 - 0.15)
  g.add(cord)
  const hang = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), gold)
  hang.position.set(0.95, TOPY - 0.12, 0.22)
  g.add(hang)
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 16), gold)
  tassel.position.set(0.95, TOPY - 0.45, 0.22)
  g.add(tassel)
  g.traverse((m) => m.isMesh && (m.castShadow = true))
  return g
}
function crown() {
  const g = new THREE.Group()
  const gold = new THREE.MeshPhysicalMaterial({ color: '#ffcb2e', metalness: 0.55, roughness: 0.22, clearcoat: 0.6, emissive: '#ff9d00', emissiveIntensity: 0.08 })
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.34, 48, 1, true), gold)
  band.material.side = THREE.DoubleSide
  g.add(band)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 20), gold)
    spike.position.set(Math.sin(a) * 0.6, 0.34, Math.cos(a) * 0.6)
    g.add(spike)
    sphere(g, 0.065, gold, [Math.sin(a) * 0.6, 0.56, Math.cos(a) * 0.6], [1, 1, 1], 16)
  }
  const gems = ['#ff4f7b', '#3fa9ff', '#3fd37a']
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.75
    sphere(g, 0.085, gloss(gems[i]), [Math.sin(a) * 0.65, 0, Math.cos(a) * 0.65], [1, 1, 0.6], 20)
  }
  g.position.set(0.05, TOPY - 0.06, -0.02)
  g.rotation.set(-0.12, 0, -0.12)
  g.traverse((m) => m.isMesh && (m.castShadow = true))
  return g
}
function heartShape(s) {
  const h = new THREE.Shape()
  h.moveTo(0, -0.18 * s)
  h.bezierCurveTo(-0.32 * s, 0.02 * s, -0.22 * s, 0.26 * s, 0, 0.12 * s)
  h.bezierCurveTo(0.22 * s, 0.26 * s, 0.32 * s, 0.02 * s, 0, -0.18 * s)
  return h
}
function glasses(kind) {
  const g = new THREE.Group()
  const frameM =
    kind === 'heart' ? gloss('#e0527f') : kind === 'sun' ? gloss('#1c1c22', { roughness: 0.25 }) : gloss('#7a4a2a', { roughness: 0.3 })
  const lensM =
    kind === 'sun'
      ? gloss('#20242c', { transparent: true, opacity: 0.92, roughness: 0.05 })
      : gloss(kind === 'heart' ? '#ff9cc0' : '#cfe9ff', { transparent: true, opacity: kind === 'heart' ? 0.6 : 0.28, roughness: 0.05 })
  const pts = []
  for (const s of [-1, 1]) {
    const e = onHead(s * 0.5, 3.0, 0.16)
    pts.push(e)
    const lg = new THREE.Group()
    if (kind === 'round') {
      lg.add(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.04, 16, 48), frameM))
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 48), lensM)
      lg.add(lens)
    } else if (kind === 'heart') {
      const sh = heartShape(1.35)
      const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 3 }), frameM)
      lg.add(ring)
      const lens = new THREE.Mesh(new THREE.ShapeGeometry(heartShape(1.2)), lensM)
      lens.position.z = 0.09
      lg.add(lens)
    } else {
      const r = new THREE.Shape()
      const w = 0.34, h = 0.24, rad = 0.1
      r.moveTo(-w + rad, -h)
      r.lineTo(w - rad, -h)
      r.quadraticCurveTo(w, -h, w, -h + rad)
      r.lineTo(w, h - rad * 0.3)
      r.lineTo(-w, h - rad * 0.3)
      r.lineTo(-w, -h + rad)
      r.quadraticCurveTo(-w, -h, -w + rad, -h)
      lg.add(new THREE.Mesh(new THREE.ExtrudeGeometry(r, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), lensM))
      const top = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.08, 0.1, 2, 0.03), frameM)
      top.position.set(0, h, 0.03)
      lg.add(top)
    }
    lg.position.copy(e.p)
    faceTo(lg, e.n)
    g.add(lg)
  }
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), frameM)
  bridge.position.copy(pts[0].p).add(pts[1].p).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.02, 0.06))
  bridge.rotation.z = Math.PI / 2
  g.add(bridge)
  g.traverse((m) => m.isMesh && (m.castShadow = true))
  return g
}

export const ACCESSORIES = {
  'hat-flower': flowerPin,
  'hat-ribbon': ribbon,
  'hat-cap': cap,
  'hat-grad': gradCap,
  'hat-crown': crown,
  'glasses-round': () => glasses('round'),
  'glasses-heart': () => glasses('heart'),
  'glasses-sun': () => glasses('sun'),
}

/* ---------------- 배경 (동그란 창 안에 보이는 작은 풍경) ---------------- */
function gradientPlane(stops, w = 20, h = 20) {
  const c = document.createElement('canvas')
  c.width = 16
  c.height = 256
  const x = c.getContext('2d')
  const gr = x.createLinearGradient(0, 0, 0, 256)
  stops.forEach(([o, col]) => gr.addColorStop(o, col))
  x.fillStyle = gr
  x.fillRect(0, 0, 16, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }))
  return m
}
function puff(g, x, y, z, s, color = '#ffffff', emissive = '#eaf4ff') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, emissive, emissiveIntensity: 0.35 })
  for (const [dx, dy, r] of [[0, 0, 0.6], [0.6, -0.1, 0.45], [-0.6, -0.12, 0.45], [0.25, 0.3, 0.42]]) sphere(g, r * s, m, [x + dx * s, y + dy * s, z], [1, 0.85, 0.8], 24)
}
function waves(g, colors, y) {
  for (let i = -6; i <= 6; i++)
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.5, 1.05, 2, 0.12), new THREE.MeshStandardMaterial({ color: colors[(i + k + 12) % colors.length], roughness: 0.3 }))
      b.position.set(i * 1.0, y - k * 0.35 + Math.sin(i * 1.3 + k) * 0.08, 1 - k * 1.2)
      b.receiveShadow = true
      g.add(b)
    }
}
export const BACKGROUNDS = {
  'bg-sea': () => {
    const g = new THREE.Group()
    const sky = gradientPlane([[0, '#7cc6ff'], [0.6, '#cdeeff'], [1, '#e9f8ff']])
    sky.position.z = -6
    g.add(sky)
    waves(g, ['#3fa3f0', '#56b6f7', '#2f8fdf', '#6cc6ff'], -2.6)
    sphere(g, 0.7, new THREE.MeshBasicMaterial({ color: '#fff1a8' }), [2.6, 2.6, -5])
    puff(g, -2.4, 1.6, -4, 1.2)
    puff(g, 1.4, 0.6, -4.5, 0.8)
    return g
  },
  'bg-sunset': () => {
    const g = new THREE.Group()
    const sky = gradientPlane([[0, '#ff9e7a'], [0.45, '#ffc58a'], [0.75, '#ffe1b0'], [1, '#ffd0a0']])
    sky.position.z = -6
    g.add(sky)
    sphere(g, 1.3, new THREE.MeshBasicMaterial({ color: '#ff7a3d' }), [1.2, -1.3, -5.5])
    waves(g, ['#c26a8f', '#d9808f', '#b25d86', '#e29a8f'], -2.6)
    puff(g, -2.3, 1.8, -4, 1.1, '#ffd9c2', '#ffb08a')
    puff(g, 2.4, 2.4, -4.5, 0.8, '#ffd9c2', '#ffb08a')
    return g
  },
  'bg-sakura': () => {
    const g = new THREE.Group()
    const sky = gradientPlane([[0, '#ffd3e4'], [0.7, '#ffeef5'], [1, '#fff7fa']])
    sky.position.z = -6
    g.add(sky)
    const grass = new THREE.Mesh(new RoundedBoxGeometry(14, 1, 4, 2, 0.2), new THREE.MeshStandardMaterial({ color: '#9fdc74', roughness: 0.8 }))
    grass.position.set(0, -3.1, -0.5)
    g.add(grass)
    const pinks = ['#ffb3cf', '#ff9cc0', '#ffc6da', '#ff8fb6']
    for (const [x, s] of [[-2.9, 1.1], [3.0, 1.0]]) {
      const tr = new THREE.Mesh(new RoundedBoxGeometry(0.35 * s, 2.6 * s, 0.35 * s, 2, 0.08), new THREE.MeshStandardMaterial({ color: '#7b4f2c' }))
      tr.position.set(x, -1.6, -2)
      g.add(tr)
      for (let i = 0; i < 7; i++) {
        const b = new THREE.Mesh(new RoundedBoxGeometry(1.2 * s, 1.0 * s, 1.2 * s, 3, 0.25), new THREE.MeshStandardMaterial({ color: pinks[i % 4], roughness: 0.7 }))
        b.position.set(x + Math.cos(i * 1.7) * 0.9 * s, 0.3 + Math.sin(i * 2.3) * 0.5 * s + (i % 3) * 0.3, -2 + Math.sin(i) * 0.5)
        g.add(b)
      }
    }
    const pm = new THREE.MeshStandardMaterial({ color: '#ff9cc0', roughness: 0.6 })
    for (let i = 0; i < 18; i++) {
      const p = sphere(g, 0.09, pm, [Math.sin(i * 7.3) * 3.6, Math.cos(i * 3.1) * 2.6, -1 + Math.sin(i) * 0.5], [1, 0.5, 0.25], 12)
      p.rotation.z = i
    }
    return g
  },
  'bg-night': () => {
    const g = new THREE.Group()
    const sky = gradientPlane([[0, '#18234f'], [0.6, '#2a3766'], [1, '#3d4c86']])
    sky.position.z = -6
    g.add(sky)
    const moon = sphere(g, 0.9, new THREE.MeshStandardMaterial({ color: '#fff3b8', emissive: '#ffe680', emissiveIntensity: 0.55, roughness: 0.9 }), [2.4, 2.4, -4.5])
    void moon
    for (const [x, y, r] of [[2.1, 2.6, 0.18], [2.7, 2.2, 0.12], [2.3, 2.1, 0.08]]) sphere(g, r, new THREE.MeshStandardMaterial({ color: '#f0d98a', emissive: '#e8c860', emissiveIntensity: 0.4 }), [x, y, -3.75], [1, 1, 0.3], 16)
    const starM = new THREE.MeshBasicMaterial({ color: '#fff7c8' })
    for (let i = 0; i < 26; i++) {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + (i % 3) * 0.03), starM)
      st.position.set(Math.sin(i * 12.9898) * 3.8, Math.cos(i * 78.233) * 3.4, -4)
      g.add(st)
    }
    puff(g, -2.6, -1.8, -3, 1.0, '#53608f', '#3a4675')
    puff(g, 2.4, -2.6, -3, 1.2, '#53608f', '#3a4675')
    return g
  },
}
