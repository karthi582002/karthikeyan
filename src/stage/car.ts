import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { tone } from './materials'

/**
 * The race car, as geometry. x runs from the nose (-) to the tail (+), y is up
 * and z is across. Each part is merged into one or two meshes with its colors
 * baked in, so the whole car takes only a handful of draws.
 */
type V3 = [number, number, number]
export const TINT = { blue: '#2b6ff2', white: '#eef2f9', cyan: '#4cc3e6', lavender: '#9d8cf8', dark: '#22304a', tire: '#1c2536', steel: '#cfd8e5' }

class Kit {
  private parts: THREE.BufferGeometry[] = []
  private festive: boolean
  constructor(festive: boolean) { this.festive = festive }
  add(g: THREE.BufferGeometry, color: string, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) {
    const n = g.index ? g.toNonIndexed() : g
    if (n !== g) g.dispose()
    n.deleteAttribute('uv')
    n.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)))
    const c = new THREE.Color(tone(color, this.festive))
    const a = new Float32Array(n.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b }
    n.setAttribute('color', new THREE.BufferAttribute(a, 3))
    this.parts.push(n)
    return this
  }
  box(s: V3, at: V3, color: string, turn?: V3, r = 0.04) { return this.add(new RoundedBoxGeometry(...s, 3, Math.min(r, Math.min(...s) * 0.45)), color, at, turn) }
  /** Axis: 'z' for wheels, 'x' along the car, 'y' upright. */
  drum(r: number, h: number, at: V3, color: string, axis: 'x' | 'y' | 'z' = 'z', soft = 0.05) {
    const s = Math.min(soft, h * 0.45, r * 0.45)
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, -h / 2)]
    for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + (i / 4) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, -h / 2 + s + Math.sin(a) * s)) }
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, h / 2 - s + Math.sin(a) * s)) }
    pts.push(new THREE.Vector2(0, h / 2))
    return this.add(new THREE.LatheGeometry(pts, 44), color, at, axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : [0, 0, 0])
  }
  ring(R: number, r: number, at: V3, color: string, turn: V3 = [0, 0, 0]) { return this.add(new THREE.TorusGeometry(R, r, 10, 48), color, at, turn) }
  rod(a: V3, b: V3, r: number, color: string) {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)]
    const d = q.clone().sub(p)
    const g = new THREE.CylinderGeometry(r, r, d.length(), 10)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    const m = p.add(q).multiplyScalar(0.5)
    return this.add(g, color, [m.x, m.y, m.z])
  }
  tube(pts: V3[], r: number, color: string, n = 40) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 9), color) }
  /** A smooth body through rounded cross-sections: [x, y, z, half width, half height]. */
  hull(sections: [number, number, number, number, number][], color: string) {
    const N = 34
    const steps = (sections.length - 1) * 7
    const track = [1, 2, 3, 4].map((k) => new THREE.CatmullRomCurve3(sections.map((s) => new THREE.Vector3(s[0], s[k], 0)), false, 'catmullrom', 0.5))
    const v = new THREE.Vector3()
    const pos: number[] = []
    const idx: number[] = []
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const [y, z, w, h] = track.map((c) => c.getPoint(u, v).y)
      // Closed softly at both ends.
      const end = Math.min(1, Math.sqrt(Math.min(1, Math.min(i, steps - i) / 3)) + 0.02)
      for (let j = 0; j < N; j++) {
        const a = (j / N) * Math.PI * 2
        const [c, s] = [Math.cos(a), Math.sin(a)]
        pos.push(v.x, y + Math.max(0.01, h) * end * Math.sign(s) * Math.abs(s) ** 0.78, z + Math.max(0.01, w) * end * Math.sign(c) * Math.abs(c) ** 0.78)
      }
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < N; j++) {
      const [a, b] = [i * N + j, i * N + ((j + 1) % N)]
      idx.push(a, a + N, b, b, a + N, b + N)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return this.add(g, color)
  }
  done() {
    const g = mergeGeometries(this.parts)
    this.parts.forEach((p) => p.dispose())
    return g
  }
}

const both = (f: (s: 1 | -1) => void) => { f(1); f(-1) }

export function buildCar(festive: boolean) {
  const T = TINT
  const body = new Kit(festive)
  body.hull([[-8.3, 0.72, 0, 0.16, 0.12], [-7.6, 0.8, 0, 0.42, 0.2], [-6, 0.98, 0, 0.56, 0.3], [-4.2, 1.18, 0, 0.72, 0.42], [-2.6, 1.32, 0, 0.92, 0.56], [-1.2, 1.36, 0, 1.02, 0.62], [0.4, 1.36, 0, 1.05, 0.64], [1.5, 1.3, 0, 1, 0.58]], T.blue)
  body.box([9.4, 0.12, 3.9], [0.5, 0.55, 0], T.dark)
  body.hull([[-2.1, 1.86, 0, 0.42, 0.12], [-1.2, 1.92, 0, 0.6, 0.14], [0.3, 1.92, 0, 0.56, 0.12]], T.dark)
  body.add(new THREE.SphereGeometry(0.5, 32, 22), '#ffffff', [-0.75, 2.3, 0])
  body.box([0.52, 0.3, 0.86], [-1.02, 2.34, 0], '#1b2a45', undefined, 0.13)
  body.ring(0.5, 0.05, [-0.75, 2.3, 0], T.lavender)
  body.tube([[0.35, 2.02, -0.66], [-0.6, 2.62, -0.7], [-1.6, 2.72, -0.42], [-2, 2.7, 0], [-1.6, 2.72, 0.42], [-0.6, 2.62, 0.7], [0.35, 2.02, 0.66]], 0.085, T.dark)
  body.rod([-2, 2.7, 0], [-2.5, 1.86, 0], 0.075, T.dark)
  // The engine is made of the work itself: a data store, a processor and its pipes.
  for (let k = 0; k < 4; k++) body.drum(0.44, 0.42, [1.75 + k * 0.46, 1.5, 0], k % 2 ? T.cyan : '#ffffff', 'x', 0.07)
  body.box([1.3, 0.75, 1.15], [4.35, 1.35, 0], T.lavender, undefined, 0.12)
  for (let i = 0; i < 4; i++) body.box([0.2, 0.09, 0.7], [3.95 + i * 0.27, 1.77, 0], '#ffffff', undefined, 0.02)
  body.box([1.7, 0.3, 0.34], [5.9, 1.2, 0], T.dark)
  for (const x of [-5.6, 5.4]) both((s) => {
    for (const d of [-0.6, 0.6]) {
      body.rod([x + d, 1.35, s * 0.5], [x, 1.4, s * 2.0], 0.05, T.dark)
      body.rod([x + d, 0.9, s * 0.5], [x, 0.85, s * 2.0], 0.05, T.dark)
    }
  })

  const steel = new Kit(festive)
  both((s) => {
    for (let k = 0; k < 3; k++) steel.tube([[3.9 + k * 0.42, 1.4, s * 0.55], [3.9 + k * 0.42, 1.5, s * 0.95], [4.4 + k * 0.3, 1.05, s * 1.0], [5.7, 1.0, s * 0.5]], 0.075, T.steel, 24)
    steel.rod([5.5, 0.98, s * 0.5], [6.9, 1.02, s * 0.5], 0.2, T.steel)
    steel.ring(0.21, 0.05, [6.9, 1.02, s * 0.5], T.steel, [0, Math.PI / 2, 0])
    for (const x of [-5.6, 5.4]) steel.rod([x, 1.12, s * 0.5], [x, 1.12, s * 2.2], 0.09, T.steel)
  })

  const pod = (s: 1 | -1) => new Kit(festive)
    .hull([[-1.3, 1.05, s * 1.5, 0.3, 0.3], [-1, 1.1, s * 1.55, 0.5, 0.44], [0.6, 1.1, s * 1.55, 0.56, 0.46], [2.6, 1, s * 1.4, 0.42, 0.36], [4.6, 0.85, s * 1, 0.16, 0.18]], T.white)
    .box([0.08, 0.5, 0.72], [-1.34, 1.12, s * 1.55], T.dark, undefined, 0.02)
    .hull([[-0.6, 1.12, s * 2.09, 0.03, 0.08], [0.8, 1.1, s * 2.1, 0.035, 0.1], [2.2, 1.02, s * 1.88, 0.03, 0.07]], T.cyan)
    .done()

  const cover = new Kit(festive)
    .hull([[0.7, 2.0, 0, 0.5, 0.42], [1.0, 2.3, 0, 0.56, 0.62], [1.85, 2.2, 0, 0.62, 0.68], [3.4, 1.86, 0, 0.6, 0.6], [5.2, 1.5, 0, 0.36, 0.4], [6.4, 1.3, 0, 0.12, 0.16]], T.blue)
    .box([3, 1, 0.07], [3.5, 2.55, 0], T.blue, [0, 0, -0.2])
    .drum(0.3, 0.14, [0.72, 2.46, 0], T.dark, 'x', 0.03)
    .done()

  const front = new Kit(festive)
  ;([[0.42, 0.06, 1.25, T.white], [0.66, 0.2, 0.7, T.blue], [0.84, 0.32, 0.5, T.cyan]] as const).forEach(([y, a, w, c]) => front.box([w, 0.08, 5.3], [-9.1 + (1.25 - w) * 0.5, y, 0], c, [0, 0, a], 0.03))
  both((s) => front.box([1.7, 0.75, 0.09], [-9, 0.66, s * 2.65], T.blue))

  const rear = new Kit(festive)
  both((s) => rear.box([1.5, 1.9, 0.09], [8.6, 2.2, s * 1.75], T.blue, undefined, 0.05))
  rear.box([1, 0.1, 3.45], [8.5, 2.95, 0], T.white, [0, 0, -0.18]).box([0.6, 0.08, 3.45], [8.85, 2.6, 0], T.cyan, [0, 0, -0.3], 0.03).box([0.25, 1.7, 0.3], [8.2, 1.7, 0], T.dark, undefined, 0.05)

  const wheel = (w: number) => {
    const k = new Kit(festive).drum(1.12, w, [0, 0, 0], T.tire, 'z', 0.2).drum(0.72, w + 0.04, [0, 0, 0], '#ffffff').drum(0.2, w + 0.22, [0, 0, 0], T.blue)
    both((s) => {
      k.ring(0.92, 0.03, [0, 0, (s * w) / 2], T.cyan)
      for (let i = 0; i < 7; i++) { const a = i * 0.8976; k.box([0.5, 0.13, 0.06], [Math.cos(a) * 0.44, Math.sin(a) * 0.44, s * (w / 2 + 0.03)], T.dark, [0, 0, a], 0.02) }
    })
    return k.done()
  }
  return { body: body.done(), steel: steel.done(), podL: pod(1), podR: pod(-1), cover, front: front.done(), rear: rear.done(), narrow: wheel(0.72), wide: wheel(0.86) }
}
