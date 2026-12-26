import * as THREE from 'three'

type V3 = [number, number, number]
export type Path = (t: number, out: THREE.Vector3) => THREE.Vector3
/** Width, thickness and twist (radians) of a ribbon at a point along it. */
export type Section = (t: number) => [width: number, thickness: number, twist: number]

export function curve(points: V3[], tension = 0.5): Path {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension)
  return (t, out) => c.getPoint(Math.min(1, Math.max(0, t)), out)
}

/** Sweeps a soft-edged flat band along a path. `up` keeps the band from flipping. */
export function sweep(path: Path, section: Section, segments = 180, up: V3 = [0, 1, 0], colors?: (t: number, c: THREE.Color) => void) {
  const R = 14
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const col: number[] = []
  const idx: number[] = []
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3()
  const T = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(...up)
  const s2 = new THREE.Vector3(), n2 = new THREE.Vector3(), n = new THREE.Vector3()
  const c = new THREE.Color('#ffffff')
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    path(t, p)
    path(Math.min(1, t + 0.002), a)
    path(Math.max(0, t - 0.002), b)
    T.subVectors(a, b).normalize()
    S.crossVectors(U, T).normalize()
    N.crossVectors(T, S)
    const [w, h, tw] = section(t)
    s2.copy(S).multiplyScalar(Math.cos(tw)).addScaledVector(N, Math.sin(tw))
    n2.copy(N).multiplyScalar(Math.cos(tw)).addScaledVector(S, -Math.sin(tw))
    colors?.(t, c)
    for (let j = 0; j <= R; j++) {
      const q = (j / R) * Math.PI * 2
      const cx = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.55
      const cy = Math.sin(q)
      pos.push(p.x + s2.x * cx * w * 0.5 + n2.x * cy * h * 0.5, p.y + s2.y * cx * w * 0.5 + n2.y * cy * h * 0.5, p.z + s2.z * cx * w * 0.5 + n2.z * cy * h * 0.5)
      n.copy(s2).multiplyScalar(Math.cos(q) * h).addScaledVector(n2, Math.sin(q) * w).normalize()
      nor.push(n.x, n.y, n.z)
      uv.push(t, 0.5 + cx * 0.5)
      col.push(c.r, c.g, c.b)
    }
  }
  const row = R + 1
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < R; j++) {
      const k = i * row + j
      idx.push(k, k + 1, k + row, k + 1, k + row + 1, k + row)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}

function roundedRect(w: number, h: number, r: number, y0 = 0) {
  const s = new THREE.Shape()
  const x = -w / 2
  s.moveTo(x + r, y0).lineTo(x + w - r, y0).quadraticCurveTo(x + w, y0, x + w, y0 + r)
  s.lineTo(x + w, y0 + h - r).quadraticCurveTo(x + w, y0 + h, x + w - r, y0 + h)
  s.lineTo(x + r, y0 + h).quadraticCurveTo(x, y0 + h, x, y0 + h - r)
  s.lineTo(x, y0 + r).quadraticCurveTo(x, y0, x + r, y0)
  return s
}

/** An upright slab with a round opening, extruded along z and centred on it. */
export function gate(w: number, h: number, hole: { y: number; r: number }, depth: number, radius = 0.22) {
  const s = roundedRect(w, h, radius)
  if (hole.r > 0) s.holes.push(new THREE.Path().absarc(0, hole.y, hole.r, 0, Math.PI * 2, true))
  return extrude(s, depth, 0.03)
}

/** A flat tray or tile with rounded corners, lying on the xz plane with its top at y = depth. */
export function tile(w: number, d: number, depth: number, radius = 0.2, bevel = 0.03) {
  const g = extrude(roundedRect(w, d, radius, -d / 2), depth, bevel)
  g.rotateX(-Math.PI / 2)
  g.translate(0, depth / 2, 0)
  return g
}

/** One wing of a round plan, standing on y = 0. */
export function wing(r0: number, r1: number, a0: number, a1: number, height: number, gap: number) {
  const o = (r: number) => Math.asin(Math.min(0.99, gap / r))
  const s = new THREE.Shape()
  s.absarc(0, 0, r1, a0 + o(r1), a1 - o(r1), false)
  s.absarc(0, 0, r0, a1 - o(r0), a0 + o(r0), true)
  const g = extrude(s, height, 0.025, 28)
  g.rotateX(-Math.PI / 2)
  g.translate(0, height / 2, 0)
  return g
}

export function extrude(shape: THREE.Shape, depth: number, bevel: number, curveSegments = 40) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments,
  })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}
