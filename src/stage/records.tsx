import { useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Still, palette, tone, useLook } from './materials'
import { ease } from './parts'

export const N = 126 // seven branches, three systems, six records each
const COLORS = [palette.blue, palette.cyan, palette.lavender]
export const hash = (n: number) => { const s = Math.sin(n * 91.3 + 7.7) * 43758.5; return s - Math.floor(s) }

export interface Pose { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 }
export const pose = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0): Pose => ({
  p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s: new THREE.Vector3(sx, sy, sz),
})

/** The ring chart takes ten records of each system; the rest fill the other charts. */
export function sortRecords() {
  const all = Array.from({ length: N }, (_, i) => i)
  const donut = [0, 1, 2].flatMap((s) => all.filter((i) => i % 3 === s).slice(4, 14))
  return { donut, rest: all.filter((i) => !donut.includes(i)) }
}
export const BARS = [4, 6, 3, 7, 5, 6, 4]
const UP = new THREE.Vector3(0, 1, 0)

/**
 * Draws the records between two arrangements. `path` bends each flight, given the
 * act, the record's own progress and its number.
 */
export function Records({ progress, acts, path, fall = 5 }: {
  progress: { current: number }; acts: Pose[][]; path: (p: THREE.Vector3, act: number, u: number, i: number) => void; fall?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 3, 0.12), [])
  const t = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), r: new THREE.Quaternion() }), [])
  const last = useRef(-1)
  const born = useRef(0)
  const still = useContext(Still)
  const { festive } = useLook()
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) ref.current!.setColorAt(i, c.set(tone(COLORS[i % 3], festive)))
    ref.current!.instanceColor!.needsUpdate = true
    last.current = -1
  }, [festive])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  useFrame((state, dt) => {
    const f = progress.current * 4
    if (!still) born.current += Math.min(dt, 0.05)
    // Until the visitor scrolls, the records arrive from above and then hover.
    const loose = still ? 0 : Math.max(0, 1 - f * 2.5)
    if (loose === 0 && Math.abs(f - last.current) < 0.0004) return
    last.current = f
    const now = state.clock.elapsedTime
    const k = Math.min(3, Math.floor(f))
    const local = f - k
    // The dashboard has to stand up before anything lands on it.
    const head = k === 3 ? 0.26 : 0
    for (let i = 0; i < N; i++) {
      const a = acts[k][i]
      const b = acts[k + 1][i]
      const wait = head + hash(i + 200) * (k === 3 ? 0.2 : 0.32)
      const u = ease(local, wait, wait + (k === 3 ? 0.5 : 0.64))
      t.p.lerpVectors(a.p, b.p, u)
      path(t.p, k, u, i)
      t.q.slerpQuaternions(a.q, b.q, u)
      t.s.lerpVectors(a.s, b.s, u)
      if (loose > 0) {
        const drop = 1 - ease(born.current, 0.1 + hash(i + 5) * 1.1, 1 + hash(i + 5) * 1.5)
        t.p.y += (drop * fall + Math.sin(now * 0.9 + i) * 0.05) * loose
        t.r.setFromAxisAngle(UP, Math.sin(now * 0.4 + i * 1.7) * 0.28 * loose + drop * 3)
        t.q.premultiply(t.r)
      }
      ref.current!.setMatrixAt(i, t.m.compose(t.p, t.q, t.s))
    }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[geometry, undefined, N]} frustumCulled={false} castShadow receiveShadow><meshStandardMaterial roughness={0.28} /></instancedMesh>
}
