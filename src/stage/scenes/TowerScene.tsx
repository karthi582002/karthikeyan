import { useContext, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { storyAt } from '../../data/process'
import { gate, tile, type Path } from '../geometry'
import { Glass, GlassEdge, Metal, Porcelain, Still, palette, useLook } from '../materials'
import { ease, Label, Ribbon, Shape } from '../parts'
import { Hat, Pine, Snowman } from '../festive'
import { BARS, hash, N, pose, Records, sortRecords, type Pose } from '../records'
import { ProductCamera, Studio, type View } from '../Studio'
import type { SceneProps } from '../types'

/** The five levels of the phone story, from the branches at the top down to the dashboard. */
const Y = [0, -5.6, -11, -16.4, -26]
const seat = (b: number): [number, number, number] => {
  const a = Math.PI * (1.06 - (b / 6) * 1.12)
  return [Math.cos(a) * 1.95, (b % 2) * 0.34, Math.sin(a) * -1.3 + 0.35]
}
const FRONT = 0.2

function choreograph(): Pose[][] {
  const { donut, rest } = sortRecords()
  const floor = Y[4]
  const board: Pose[] = new Array(N)
  donut.forEach((id, k) => {
    const a = Math.PI / 2 - (k / 30) * Math.PI * 2
    board[id] = pose(Math.cos(a) * 0.62 + 0.55, floor + 4.42 + Math.sin(a) * 0.62, FRONT, 0.29, 0.105, 0.1, 0, 0, a)
  })
  let k = 0
  BARS.forEach((n, c) => { for (let r = 0; r < n; r++) board[rest[k++]] = pose(-1.56 + c * 0.52, floor + 5.62 + r * 0.175, FRONT, 0.38, 0.14, 0.1) })
  for (let i = 0; i < 19; i++) board[rest[k++]] = pose(-1.8 + i * 0.2, floor + 2.42 + 0.55 * ease(i, 0, 22) + Math.sin(i * 0.85) * 0.12, FRONT, 0.14, 0.14, 0.13)
  for (let i = 0; i < 28; i++) board[rest[k++]] = pose(-1.43 + (i % 4) * 0.95, floor + 1.68 - Math.floor(i / 4) * 0.148, FRONT, i % 4 ? 0.7 : 0.8, 0.078, 0.07)
  for (let i = 0; i < 14; i++) board[rest[k++]] = pose(-1.68 + (i % 7) * 0.56, floor + 7.82 - Math.floor(i / 7) * 0.24, FRONT, 0.46, 0.15, 0.09)
  return [
    Array.from({ length: N }, (_, i) => {
      const [x, y, z] = seat(Math.floor(i / 18))
      return pose(x + (hash(i) - 0.5) * 0.75, Y[0] + y + 0.55 + hash(i + 50) * 1.3, z + (hash(i + 90) - 0.5) * 0.65, 0.12 + hash(i + 7) * 0.26, 0.06 + hash(i + 3) * 0.07, 0.11 + hash(i + 11) * 0.15, hash(i + 20) * 3, hash(i + 30) * 3, hash(i + 40) * 3)
    }),
    // A column of records turning as it drops through the ring.
    Array.from({ length: N }, (_, i) => {
      const a = i * 2.4
      const r = 0.2 + hash(i + 60) * 0.55
      return pose(Math.cos(a) * r, Y[1] + 2.5 - (i / N) * 5, Math.sin(a) * r, 0.22, 0.085, 0.15, 0, -a, 0.25)
    }),
    Array.from({ length: N }, (_, i) => pose(-1.44 + (i % 9) * 0.36, Y[2] + 0.34, -2.34 + Math.floor(i / 9) * 0.36, 0.28, 0.1, 0.28)),
    Array.from({ length: N }, (_, i) => {
      if (i < 42) return pose(-0.36 + (i % 3) * 0.36, Y[3] + 0.36 + Math.floor(i / 6) * 0.17, -0.18 + (Math.floor(i / 3) % 2) * 0.36, 0.33, 0.14, 0.33)
      const j = i - 42
      const d = Math.floor(j / 21)
      const n = j % 21
      return pose((d % 2 ? 1.25 : -1.25) - 0.3 + (n % 3) * 0.3, Y[3] + 0.33 + Math.floor(n / 3) * 0.09, d < 2 ? -1.45 : 1.45, 0.27, 0.075, 0.4)
    }),
    board,
  ]
}

/** Records leave a tray over its front edge, so nothing passes through a floor. */
const spill = (p: THREE.Vector3, act: number, u: number, i: number) => {
  const arc = Math.sin(u * Math.PI)
  if (act >= 1) p.z += arc * (act === 1 ? 0 : 3.1 + hash(i) * 0.7)
  if (act === 0) { p.x *= 1 - arc * 0.35; p.z *= 1 - arc * 0.35 }
  if (act === 1) { p.x += arc * Math.sin(i * 2.4) * 0.8 }
}

const CARDS: [y: number, h: number, label: string][] = [[5.44, 1.72, 'By branch'], [3.62, 1.68, 'By source'], [2.13, 1.35, 'Over time'], [0.62, 1.37, 'Records']]

const SOURCES = [['ERP', palette.blue], ['CRM', palette.cyan], ['Tally-related', palette.lavender]]

function Handset({ progress }: { progress: { current: number } }) {
  const hinge = useRef<THREE.Group>(null)
  const { festive } = useLook()
  useFrame(() => { hinge.current!.rotation.x = -Math.PI / 2 * (1 - ease(progress.current * 4, 2.9, 3.4)) })
  return (
    <group position-y={Y[4]}>
      <RoundedBox args={[3.6, 0.22, 2]} radius={0.08} position={[0, 0.11, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
      <group ref={hinge} position-y={0.22}>
        <group position-y={-0.22}>
          <Shape make={() => gate(4.5, 7.85, { y: 0, r: 0 }, 0.22, 0.42)} position={[0, 0.36, -0.03]}><Porcelain color="#fbfcfe" /></Shape>
          {festive && <Hat position={[-2.0, 8.1, 0]} />}
          {CARDS.map(([y, h, label]) => (
            <group key={label} position={[0, y, 0.1]}>
              <Shape make={() => gate(4.06, h, { y: 0, r: 0 }, 0.07, 0.13)} castShadow={false}><Porcelain color="#edf3fb" /></Shape>
              {label === 'By source' && SOURCES.map(([name, c], i) => (
                <group key={name} position={[-1.78, 1.02 - i * 0.29, 0.05]}>
                  <RoundedBox args={[0.15, 0.15, 0.05]} radius={0.02}><Porcelain color={c} /></RoundedBox>
                  <Label text={name} size={0.145} weight={600} align="left" position={[0.13, 0, 0.03]} />
                </group>
              ))}
              <Label text={label} size={0.17} weight={700} color="#475569" align="left" position={[-1.88, h - 0.17, 0.04]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

const VIEWS: View[] = [
  { target: [0, Y[0] - 1.55, 0], box: [6, 9.4], yaw: 10, pitch: 27 },
  { target: [0, Y[1], 0], box: [4.6, 8.2], yaw: -26, pitch: 16 },
  { target: [0, Y[2] - 0.2, 0.1], box: [4.7, 8.4], yaw: 16, pitch: 52 },
  { target: [0, Y[3] + 0.2, 0], box: [4.8, 8.4], yaw: -24, pitch: 34 },
  { target: [0, Y[4] + 2.75, 0], box: [5.2, 12.6], yaw: -7, pitch: 5 },
]

/** The same story for tall screens: everything falls, and the camera falls with it. */
export function TowerScene({ progress, active = 4 }: SceneProps) {
  const still = useContext(Still)
  const { festive } = useLook()
  const story = useRef(still ? active / 4 : 0)
  const none = useRef(0)
  useFrame((_, dt) => {
    const goal = still ? active / 4 : storyAt(progress.current, true)
    story.current = still ? goal : story.current + (goal - story.current) * (1 - Math.exp(-Math.min(dt, 0.1) * 9))
  }, -1)
  const follow = useMemo(() => (): View => {
    const f = story.current * 4
    const k = Math.min(3, Math.floor(f))
    const u = ease(f - k, 0, k === 3 ? 0.8 : 0.96)
    const [a, b] = [VIEWS[k], VIEWS[k + 1]]
    const mix = THREE.MathUtils.lerp
    return {
      target: [0, mix(a.target[1], b.target[1], u), mix(a.target[2], b.target[2], u)], box: [mix(a.box[0], b.box[0], u), mix(a.box[1], b.box[1], u)],
      yaw: mix(a.yaw, b.yaw, u), pitch: mix(a.pitch, b.pitch, u),
    }
  }, [])
  const lit = useMemo(() => (): [number, number] => [0, follow().target[1] - 1], [follow])
  const acts = useMemo(choreograph, [])
  const spiral = useMemo((): Path => (t, o) => {
    const a = t * Math.PI * 5.6 + 0.6
    const r = 2.75 + Math.sin(t * 21) * 0.18
    return o.set(Math.cos(a) * r, 3 - t * 21, Math.sin(a) * r - 0.5)
  }, [])
  return (
    <>
      <Studio reach={5} floor={Y[4]} follow={lit} />
      <ProductCamera view={VIEWS[still ? active : 0]} follow={follow} progress={none} />
      <Ribbon path={spiral} colors={[palette.lavender, palette.cyan, palette.blue, palette.cyan, palette.lavender]} section={() => [0.3, 0.03, 0.5]} segments={320} repeat={5} />
      {Array.from({ length: 7 }, (_, b) => {
        const [x, y, z] = seat(b)
        return <RoundedBox key={b} args={[0.95, 0.3, 0.78]} radius={0.07} position={[x, Y[0] + y, z]} castShadow receiveShadow><Porcelain /></RoundedBox>
      })}
      <mesh position-y={Y[1]} rotation-x={Math.PI / 2 - 0.12} castShadow><torusGeometry args={[1.25, 0.14, 32, 110]} /><Metal color="#e6ebf3" roughness={0.12} /></mesh>
      <mesh position-y={Y[1] - 0.5} rotation-x={Math.PI / 2 + 0.1}><torusGeometry args={[1.62, 0.035, 16, 100]} /><Metal roughness={0.16} /></mesh>
      <Shape make={() => tile(3.7, 5.5, 0.24, 0.3, 0.05)} position={[0, Y[2], 0]}><Porcelain /></Shape>
      <Shape make={() => tile(4, 4.6, 0.2, 0.3, 0.05)} position={[0, Y[3], 0]}><Porcelain /></Shape>
      <Shape make={() => tile(3.6, 4.2, 0.06, 0.24, 0.02)} position={[0, Y[3] + 0.2, 0]} castShadow={false}><Glass attach="material-0" tint="#cfe5fb" /><GlassEdge tint="#8bb6fa" /></Shape>
      {festive && <>
        <Pine position={[-2.1, Y[4], -1.5]} height={2.6} star />
        <Pine position={[2.4, Y[4], -1.8]} height={2} />
        <Snowman position={[1.75, Y[4], 1.6]} />
      </>}
      <Handset progress={story} />
      <Records progress={story} acts={acts} path={spill} fall={7} />
    </>
  )
}
