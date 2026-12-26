import { useContext, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { curve, gate, tile } from '../geometry'
import { Glass, GlassEdge, Metal, Porcelain, Still, palette, useLook } from '../materials'
import { ease, Label, Ribbon, Shape } from '../parts'
import { Hat, Pine, Snowman } from '../festive'
import { BARS, hash, N, pose, Records, sortRecords, type Pose } from '../records'
import { storyAt } from '../../data/process'
import { ProductCamera, Studio, type View } from '../Studio'
import type { SceneProps } from '../types'

/** Where each act of the story takes place along x. */
const X = [-9, -4.6, 0, 4.8, 12]
const branch = (b: number): [number, number] => [X[0] - 0.4 - Math.cos(((b - 3) / 3) * 1.25) * 1.9, (b - 3) * 0.95]

const FRONT = 0.2

/** Five arrangements of the same 126 records. */
function choreograph(): Pose[][] {
  const { donut, rest } = sortRecords()
  const board: Pose[] = new Array(N)
  donut.forEach((id, k) => {
    const a = Math.PI / 2 - (k / 30) * Math.PI * 2
    board[id] = pose(X[4] + 2.15 + Math.cos(a) * 0.68, 3.22 + Math.sin(a) * 0.68, FRONT, 0.3, 0.115, 0.1, 0, 0, a)
  })
  let k = 0
  BARS.forEach((n, c) => { for (let r = 0; r < n; r++) board[rest[k++]] = pose(X[4] - 3.32 + c * 0.5, 2.62 + r * 0.19, FRONT, 0.36, 0.155, 0.1) })
  for (let i = 0; i < 19; i++) board[rest[k++]] = pose(X[4] - 3.42 + i * 0.18, 1.12 + 0.62 * ease(i, 0, 22) + Math.sin(i * 0.85) * 0.13, FRONT, 0.13, 0.13, 0.13)
  for (let i = 0; i < 28; i++) board[rest[k++]] = pose(X[4] + 0.98 + (i % 4) * 0.79, 1.88 - Math.floor(i / 4) * 0.155, FRONT, i % 4 ? 0.58 : 0.7, 0.08, 0.07)
  for (let i = 0; i < 14; i++) board[rest[k++]] = pose(X[4] - 3.42 + i * 0.527, 4.72, FRONT, 0.42, 0.17, 0.09)

  return [
    Array.from({ length: N }, (_, i) => {
      const [bx, bz] = branch(Math.floor(i / 18))
      return pose(bx + (hash(i) - 0.5) * 0.85, 0.6 + hash(i + 50) * 1.25, bz + (hash(i + 90) - 0.5) * 0.75, 0.13 + hash(i + 7) * 0.3, 0.06 + hash(i + 3) * 0.07, 0.12 + hash(i + 11) * 0.16, hash(i + 20) * 3, hash(i + 30) * 3, hash(i + 40) * 3)
    }),
    Array.from({ length: N }, (_, i) => {
      const a = i * 2.4
      const r = 0.12 + hash(i + 60) * 0.42
      return pose(X[1] - 2.4 + (i / N) * 4.8, 1.75 + Math.sin(a) * r, Math.cos(a) * r, 0.24, 0.09, 0.16, 0, 0, (hash(i) - 0.5) * 0.5)
    }),
    Array.from({ length: N }, (_, i) => pose(X[2] - 2.34 + (i % 14) * 0.36, 0.34, -1.44 + Math.floor(i / 14) * 0.36, 0.28, 0.1, 0.28)),
    Array.from({ length: N }, (_, i) => {
      if (i < 42) return pose(X[3] - 0.36 + (i % 3) * 0.36, 0.36 + Math.floor(i / 6) * 0.17, -0.18 + (Math.floor(i / 3) % 2) * 0.36, 0.33, 0.14, 0.33)
      const j = i - 42
      const d = Math.floor(j / 21)
      const n = j % 21
      return pose(X[3] + (d % 2 ? 1.5 : -1.5) - 0.3 + (n % 3) * 0.3, 0.33 + Math.floor(n / 3) * 0.09, d < 2 ? -1.15 : 1.15, 0.27, 0.075, 0.4)
    }),
    board,
  ]
}

const CARDS: [x: number, y: number, w: number, h: number, label: string][] = [
  [-1.82, 2.42, 3.8, 1.96, 'By branch'], [2.15, 2.42, 3.4, 1.96, 'By source'], [-1.82, 0.78, 3.8, 1.5, 'Over time'], [2.15, 0.78, 3.4, 1.5, 'Records'],
]

/** Lies flat until the data is ready, then stands up. */
function Dashboard({ progress }: { progress: { current: number } }) {
  const hinge = useRef<THREE.Group>(null)
  const { festive } = useLook()
  useFrame(() => { hinge.current!.rotation.x = -Math.PI / 2 * (1 - ease(progress.current * 4, 2.8, 3.36)) })
  return (
    <group position-x={X[4]}>
      <RoundedBox args={[5.2, 0.22, 2]} radius={0.08} position={[0, 0.11, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
      <group ref={hinge} position={[0, 0.22, 0]}>
        <group position-y={-0.22}>
          <Shape make={() => gate(8.3, 4.62, { y: 0, r: 0 }, 0.2, 0.22)} position={[0, 0.5, -0.02]}><Porcelain color="#fbfcfe" /></Shape>
          {festive && <Hat position={[-3.95, 5.02, 0]} />}
          {CARDS.map(([x, y, w, h, label]) => (
            <group key={label} position={[x, y, 0.09]}>
              <Shape make={() => gate(w, h, { y: 0, r: 0 }, 0.07, 0.12)} castShadow={false}><Porcelain color="#edf3fb" /></Shape>
              <Label text={label} size={0.155} weight={700} color="#475569" align="left" position={[-w / 2 + 0.14, h - 0.15, 0.04]} />
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

const VIEWS: View[] = [
  { target: [X[0] - 0.9, 0.85, 0], box: [8.6, 5], yaw: 34, pitch: 25 },
  { target: [X[1], 1.4, 0], box: [7.6, 4.6], yaw: 24, pitch: 12 },
  { target: [X[2], 0.3, 0], box: [7.2, 5], yaw: 10, pitch: 40 },
  { target: [X[3], 0.7, 0], box: [6.6, 4.8], yaw: -22, pitch: 27 },
  { target: [X[4], 2.72, 0], box: [9.9, 5.9], yaw: -9, pitch: 6 },
]

const hop = (p: THREE.Vector3, act: number, u: number, i: number) => { p.y += Math.sin(u * Math.PI) * (act === 0 ? 0.5 : 1 + hash(i) * 0.7) }

/** The whole process in one take: scattered records at the branches end as a dashboard. */
export function StoryScene({ progress, active = 4 }: SceneProps) {
  const still = useContext(Still)
  const { festive } = useLook()
  // The story holds on its first and last frames, and trails the scroll slightly.
  const story = useRef(still ? active / 4 : 0)
  const none = useRef(0)
  useFrame((_, dt) => {
    const goal = still ? active / 4 : storyAt(progress.current)
    story.current = still ? goal : story.current + (goal - story.current) * (1 - Math.exp(-Math.min(dt, 0.1) * 9))
  }, -1)
  const follow = useMemo(() => () => {
    const f = story.current * 4
    const k = Math.min(3, Math.floor(f))
    const u = ease(f - k, 0, k === 3 ? 0.75 : 0.96)
    const a = VIEWS[k]
    const b = VIEWS[k + 1]
    const mix = THREE.MathUtils.lerp
    return {
      target: [0, 1, 2].map((i) => mix(a.target[i], b.target[i], u)) as View['target'],
      box: [mix(a.box[0], b.box[0], u), mix(a.box[1], b.box[1], u)] as View['box'],
      yaw: mix(a.yaw, b.yaw, u), pitch: mix(a.pitch, b.pitch, u),
    }
  }, [])
  const lit = useMemo(() => (): [number, number] => [follow().target[0], 0], [follow])
  const acts = useMemo(choreograph, [])
  const guide = useMemo(() => curve([[-26, 0.05, -2], [-14, 0.05, 2.2], [-9, 0.05, 2.9], [-4.6, 0.05, 1.5], [0, 0.05, 2.35], [4.8, 0.05, 2.2], [8.5, 0.05, 1.7], [12, 0.05, 2.1], [18, 0.05, 1.4]]), [])
  return (
    <>
      <Studio reach={7.5} follow={lit} />
      <ProductCamera view={VIEWS[still ? active : 0]} follow={follow} progress={none} />
      <Ribbon path={guide} colors={[palette.lavender, palette.cyan, palette.blue, palette.cyan, palette.lavender]} section={() => [0.42, 0.03, 0]} segments={280} repeat={5} />
      {Array.from({ length: 7 }, (_, b) => {
        const [x, z] = branch(b)
        return <RoundedBox key={b} args={[1.05, 0.34, 0.82]} radius={0.07} position={[x, 0.17, z]} castShadow receiveShadow><Porcelain /></RoundedBox>
      })}
      <group position-x={X[1]}>
        <RoundedBox args={[1.2, 0.22, 1.9]} radius={0.08} position-y={0.11} castShadow receiveShadow><Porcelain /></RoundedBox>
        <mesh position-y={0.42} castShadow><cylinderGeometry args={[0.07, 0.07, 0.6, 24]} /><Metal /></mesh>
        <mesh position-y={1.75} rotation-y={1.05} castShadow><torusGeometry args={[1, 0.12, 36, 130]} /><Metal color="#e6ebf3" roughness={0.12} /></mesh>
      </group>
      <Shape make={() => tile(5.6, 3.8, 0.24, 0.3, 0.05)} position-x={X[2]}><Porcelain /></Shape>
      <Shape make={() => tile(4.7, 3.7, 0.2, 0.3, 0.05)} position-x={X[3]}><Porcelain /></Shape>
      <Shape make={() => tile(4.3, 3.3, 0.06, 0.24, 0.02)} position={[X[3], 0.2, 0]} castShadow={false}><Glass attach="material-0" tint="#cfe5fb" /><GlassEdge tint="#8bb6fa" /></Shape>
      {festive && <>
        <Pine position={[X[0] + 1.5, 0, -2.6]} height={2.5} />
        <Pine position={[X[0] + 2.7, 0, -3.3]} height={1.8} />
        <Pine position={[X[1] + 1.9, 0, -2.4]} height={1.7} />
        <Pine position={[X[4] - 5.6, 0, -1.6]} height={2.7} star />
        <Pine position={[X[4] + 5.4, 0, -1.2]} height={2.1} />
        <Snowman position={[X[4] + 3.5, 0, 1.9]} />
      </>}
      <Dashboard progress={story} />
      <Records progress={story} acts={acts} path={hop} />
    </>
  )
}
