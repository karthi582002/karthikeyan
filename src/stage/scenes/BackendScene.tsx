import { useMemo, useRef, type ReactNode } from 'react'
import { RoundedBox } from '@react-three/drei'
import { tile } from '../geometry'
import { Glass, GlassEdge, Metal, Porcelain, palette, useQuality } from '../materials'
import type * as THREE from 'three'
import { Beads, ease, Ease, Shape, useScrolled } from '../parts'
import { ProductCamera, Studio } from '../Studio'
import type { SceneProps } from '../types'

const W = 3.9
const D = 2.9
const GAP = 0.98
const OPEN = 0.5

const Block = ({ p, s, on, color }: { p: [number, number, number]; s: [number, number, number]; on: boolean; color?: string }) => (
  <RoundedBox args={s} radius={Math.min(0.05, s[1] * 0.4)} position={[p[0], p[1] + s[1] / 2, p[2]]} castShadow receiveShadow>
    <Porcelain color={on ? color ?? '#5b97f8' : '#fbfcfe'} />
  </RoundedBox>
)

/** What stands on each floor, from the client down to the database. */
const floors: ((on: boolean) => ReactNode)[] = [
  // Client application: a desktop window and a phone.
  (on) => <>
    <Block on={on} s={[1.75, 0.08, 1.25]} p={[-0.5, 0, -0.1]} />
    <Block on={on} color="#dceeff" s={[1.55, 0.03, 0.85]} p={[-0.5, 0.075, 0.03]} />
    <Block on={on} color="#dceeff" s={[1.55, 0.03, 0.12]} p={[-0.5, 0.075, -0.56]} />
    <Block on={on} s={[0.55, 0.08, 1]} p={[1.2, 0, 0.2]} />
    <Block on={on} color="#dceeff" s={[0.43, 0.03, 0.8]} p={[1.2, 0.075, 0.2]} />
  </>,
  // REST API: identical ports.
  (on) => [0, 1, 2, 3, 4, 5].map((i) => <Block key={i} on={on} color={i % 2 ? palette.cyan : undefined} s={[0.34, 0.24, 1.9]} p={[-1.4 + i * 0.56, 0, 0]} />),
  // Spring Boot: modules.
  (on) => [0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => <Block key={`${c}${r}`} on={on} color={(c + r) % 3 === 0 ? palette.cyan : undefined} s={[0.66, 0.16 + ((c * 3 + r * 5) % 4) * 0.075, 0.56]} p={[-1.23 + c * 0.82, 0, -0.74 + r * 0.74]} />)),
  // Security: a wall with one opening.
  (on) => <>
    <Block on={on} s={[1.2, 0.46, 0.2]} p={[-1.1, 0, 0]} />
    <Block on={on} s={[1.2, 0.46, 0.2]} p={[1.1, 0, 0]} />
    <mesh position={[0, 0.34, 0]} castShadow><torusGeometry args={[0.32, 0.055, 24, 64]} /><Metal color={on ? '#a99bff' : '#dfe5ee'} roughness={0.16} /></mesh>
  </>,
  // Services: seven bays, one for each branch.
  (on) => <>
    <Block on={on} color={palette.cyan} s={[3.1, 0.3, 0.36]} p={[0, 0, -0.85]} />
    {Array.from({ length: 7 }, (_, i) => <Block key={i} on={on} s={[0.35, 0.18, 1.35]} p={[-1.365 + i * 0.455, 0, 0.25]} />)}
  </>,
  // Repository: a rack of upright cards.
  (on) => <>
    <Block on={on} color="#dceeff" s={[2.9, 0.08, 1.3]} p={[0, 0, 0]} />
    {Array.from({ length: 11 }, (_, i) => <Block key={i} on={on} color={i % 3 === 1 ? palette.lavender : undefined} s={[0.09, 0.4, 1]} p={[-1.25 + i * 0.25, 0.07, 0]} />)}
  </>,
  // PostgreSQL.
  (on) => [-1.15, 0, 1.15].map((x, k) => [0, 1, 2].slice(0, k === 1 ? 3 : 2).map((i) => (
    <mesh key={`${x}${i}`} position={[x, 0.11 + i * 0.22, 0]} castShadow receiveShadow><cylinderGeometry args={[k === 1 ? 0.56 : 0.46, k === 1 ? 0.56 : 0.46, 0.18, 56]} /><Porcelain color={on ? (i % 2 ? palette.cyan : '#5b97f8') : '#fbfcfe'} /></mesh>
  ))),
]

export function BackendScene({ progress, active = 3, onSelect }: SceneProps) {
  const full = useQuality() === 'full'
  const top = 6 * GAP + OPEN
  const y = (i: number) => (6 - i) * GAP + (i <= active - 1 ? OPEN : 0) + 0.3
  // Request goes down one side, the answer returns up the other.
  const lines = useMemo(() => [
    (t: number, o: THREE.Vector3) => o.set(-W / 2 + 0.2, 0.35 + (1 - t) * (top + 0.25), D / 2 - 0.2),
    (t: number, o: THREE.Vector3) => o.set(W / 2 - 0.2, 0.35 + t * (top + 0.25), -D / 2 + 0.2),
  ], [top])
  const lifts = useRef<(THREE.Group | null)[]>([])
  // The tower builds itself: floors arrive from above, database first.
  useScrolled(progress, (p) => {
    floors.forEach((_, i) => {
      const k = 1 - ease(p, -0.85 + (6 - i) * 0.06, -0.4 + (6 - i) * 0.06)
      lifts.current[i]?.position.setY(k * (1.6 + (6 - i) * 0.25))
    })
  })
  return (
    <>
      <Studio reach={7} />
      <ProductCamera view={{ target: [0, 3.35, 0], box: [6.3, 8.35], yaw: 33, pitch: 22 }} progress={progress} />
      <Shape make={() => tile(W + 0.7, D + 0.7, 0.2, 0.3, 0.05)}><Porcelain /></Shape>
      {[[-1, 1], [1, -1], [-1, -1], [1, 1]].map(([x, z], i) => (
        <mesh key={i} position={[x * (W / 2 - 0.2), 0.3 + (top + 0.4) / 2, z * (D / 2 - 0.2)]} castShadow>
          <cylinderGeometry args={[i < 2 ? 0.05 : 0.03, i < 2 ? 0.05 : 0.03, top + 0.4, 20]} />
          {i < 2 ? <Porcelain color={i ? palette.lavender : palette.blue} /> : <Metal />}
        </mesh>
      ))}
      {floors.map((floor, i) => (
        <Ease key={i} y={y(i)} rate={4.5}>
          <group ref={(o) => { lifts.current[i] = o }} onClick={(e) => { e.stopPropagation(); onSelect?.(i) }}>
            <Shape make={() => tile(W, D, 0.1, 0.24, 0.025)} castShadow={false}>
              <Glass attach="material-0" tint={active === i ? '#9fcbfb' : '#cfe5f8'} density={active === i ? 0.8 : 1.7} />
              <GlassEdge tint={active === i ? '#3b82f6' : '#8fc3ef'} />
            </Shape>
            <group position-y={0.1}>{floor(active === i)}</group>
          </group>
        </Ease>
      ))}
      <Beads paths={lines} count={full ? 22 : 12} speed={0.1} size={0.085} color="#dceeff" lift={0} spread={0} />
    </>
  )
}
