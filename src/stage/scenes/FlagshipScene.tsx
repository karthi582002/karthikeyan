import { useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { samples } from '../../data/samples'
import { curve, gate, tile, type Path } from '../geometry'
import { Glass, GlassEdge, Metal, Paint, Porcelain, Still, palette, tone, useLook, useQuality } from '../materials'
import { Beads, ease, Grow, Ribbon, Shape, useScrolled } from '../parts'
import { ProductCamera, Studio, type View } from '../Studio'
import { font, Tag, useDrawn, useNarrow } from '../tags'
import type { SceneProps } from '../types'

const SYSTEMS = [['ERP', palette.blue], ['CRM', palette.cyan], ['Tally-related', palette.lavender]] as const
const colorOf = (source: string) => SYSTEMS.find(([n]) => n.startsWith(source))![1]
const STEPS = ['Clean', 'Standardize', 'Validate', 'Integrate']
const GATE = (i: number) => -1 + i * 1.32
const LINE = 1.42 // the height records travel at
const YAW = THREE.MathUtils.degToRad(15)

/** The table stands at the end of the line and faces the viewer. */
const TABLE = { x: 6.9, z: 0.1, w: 4.75, h: 3.3 }
const rowY = (i: number) => 2.33 - i * 0.325
const COLS = [0.16, 1.16, 2.02, 3.32]

const branches = Array.from({ length: 7 }, (_, i) => {
  const a = Math.PI * (0.72 + (i / 6) * 0.56)
  return { x: -0.25 + Math.cos(a) * 6.3, z: (i - 3) * 1.16 }
})

const PXU = 150 // texture pixels per scene unit
function Row({ cells, y, head = false, shown, lit }: { cells: string[]; y: number; head?: boolean; shown: () => number; lit?: () => number }) {
  const { dark, festive } = useLook()
  const W = (TABLE.w - 0.3) * PXU
  const map = useDrawn(W, 0.3 * PXU, (x) => {
    x.textBaseline = 'middle'
    x.font = font(head ? 23 : 26, head ? 700 : 600)
    x.fillStyle = head ? '#64748b' : '#1f2c40'
    cells.forEach((c, i) => {
      if (i === 1 && !head) {
        x.fillStyle = tone(colorOf(c), festive)
        x.beginPath(); x.arc(COLS[1] * PXU + 8, 23, 7, 0, 7); x.fill()
        x.fillStyle = '#1f2c40'
      }
      x.fillText(c, COLS[i] * PXU + (i === 1 && !head ? 24 : 0), 24)
    })
    if (!head) {
      x.strokeStyle = tone(palette.blue, festive)
      x.lineWidth = 5
      x.lineCap = x.lineJoin = 'round'
      x.beginPath(); x.moveTo(W - 36, 23); x.lineTo(W - 28, 31); x.lineTo(W - 13, 14); x.stroke()
    }
  }, [dark, festive])
  const ref = useRef<THREE.Group>(null)
  const bar = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => {
    const k = shown()
    ref.current!.visible = k > 0.01
    ref.current!.position.x = (1 - k) * -0.5
    ink.current!.opacity = k
    if (bar.current) bar.current.opacity = 0.05 * k + (lit?.() ?? 0) * 0.32
  })
  const ink = useRef<THREE.MeshBasicMaterial>(null)
  return (
    <group ref={ref} position={[0, y, 0.09]}>
      {!head && <mesh position-z={-0.004}><planeGeometry args={[TABLE.w - 0.3, 0.285]} /><meshBasicMaterial ref={bar} color={tone(palette.blue, festive)} transparent depthWrite={false} toneMapped={false} /></mesh>}
      <mesh><planeGeometry args={[TABLE.w - 0.3, 0.3]} /><meshBasicMaterial ref={ink} map={map} transparent depthWrite={false} toneMapped={false} /></mesh>
    </group>
  )
}

/** One travelling record: written its own way at first, in the shared form once it is standardized. */
function Card({ i, clock }: { i: number; clock: { current: number[] } }) {
  const s = samples[i]
  const { festive } = useLook()
  const narrow = useNarrow()
  const ref = useRef<THREE.Group>(null)
  const face = useRef<THREE.MeshBasicMaterial>(null)
  const c = colorOf(s.source)
  const draw = (lines: string[], done: boolean) => (x: CanvasRenderingContext2D) => {
    x.beginPath(); x.roundRect(2, 2, 236, 120, 20)
    x.fillStyle = '#ffffff'; x.fill()
    x.lineWidth = 3; x.strokeStyle = done ? tone(palette.blue, festive) : '#cbd8ea'; x.stroke()
    x.fillStyle = tone(c, festive)
    x.beginPath(); x.roundRect(14, 20, 9, 84, 5); x.fill()
    x.textBaseline = 'middle'
    x.fillStyle = '#1f2c40'
    x.font = font(33, 700); x.fillText(lines[0], 38, 43)
    x.font = font(29, 560); x.fillStyle = '#52627a'; x.fillText(lines[1], 38, 85)
  }
  const raw = useDrawn(240, 124, draw(s.raw, false), [festive])
  const done = useDrawn(240, 124, draw([s.date, s.course], true), [festive])
  const path = useMemo((): Path => curve([
    [branches[i].x + 0.1, 1.1, branches[i].z],
    [branches[i].x + 1.4, 1.55 + (i % 3) * 0.14, branches[i].z * 0.8],
    [-2.5, LINE + 0.1, branches[i].z * 0.18],
    [GATE(0), LINE, 0],
    [GATE(1.5), LINE, 0],
    [GATE(3), LINE, 0],
    [3.95, 1.55, 0.3],
    [TABLE.x - TABLE.w / 2 + 0.15, rowY(i) + 0.2, 0.4],
  ]), [i])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const t = clock.current[i]
    const g = ref.current!
    path(t, v)
    g.position.copy(v)
    const messy = 1 - THREE.MathUtils.smoothstep(v.x, GATE(0) - 0.3, GATE(1))
    const k = Math.min(1, t * 14, (1 - t) * 11) * (narrow ? 1.12 : 1)
    g.scale.setScalar(Math.max(0.001, k))
    g.rotation.set(-0.16, YAW, messy * Math.sin(i * 2.3 + t * 9) * 0.24)
    const map = v.x > GATE(1) ? done : raw
    if (face.current!.map !== map) { face.current!.map = map; face.current!.needsUpdate = true }
  })
  return (
    <group ref={ref}>
      <mesh castShadow><boxGeometry args={[1.2, 0.6, 0.03]} /><meshStandardMaterial color="#dfe9f7" roughness={0.4} transparent opacity={0} depthWrite={false} /></mesh>
      <mesh position-z={0.02} renderOrder={6}><planeGeometry args={[1.26, 0.651]} /><meshBasicMaterial ref={face} map={raw} transparent depthTest={false} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  )
}

/** A processing step: a glass frame whose opening lights up as a record goes through. */
function Step({ i, clock, paths }: { i: number; clock: { current: number[] }; paths: Path[] }) {
  const { festive } = useLook()
  const beam = useRef<THREE.MeshBasicMaterial>(null)
  const ring = useRef<THREE.MeshStandardMaterial>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  const x = GATE(i)
  const color = tone([palette.cyan, palette.blue, palette.lavender, palette.blue][i], festive)
  useFrame(() => {
    let near = 0
    clock.current.forEach((t, k) => { paths[k](t, v); near = Math.max(near, 1 - Math.abs(v.x - x) / 0.62) })
    beam.current!.opacity = 0.1 + near * 0.34
    ring.current!.emissiveIntensity = 0.12 + near * 0.7
  })
  return (
    <group position={[x, 0.22, 0]}>
      <group rotation-y={Math.PI / 2}>
        <Shape make={() => gate(2.2, 2.5, { y: LINE - 0.22, r: 0.82 }, 0.12, 0.32)} castShadow={false}>
          <Glass attach="material-0" tint={i % 2 ? '#cfe0fd' : '#c4e8f8'} /><GlassEdge tint={i % 2 ? '#7fb0f7' : '#6cc4e8'} />
        </Shape>
        <mesh position-y={LINE - 0.22} castShadow><torusGeometry args={[0.82, 0.045, 18, 90]} /><meshStandardMaterial ref={ring} color={color} emissive={color} roughness={0.25} /></mesh>
        <mesh position-y={LINE - 0.22}><circleGeometry args={[0.8, 64]} /><meshBasicMaterial ref={beam} color={color} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      </group>
      <Tag text={STEPS[i]} position={[0, i % 2 ? 3.3 : 2.88, 0]} stem={i % 2 ? 0.78 : 0.36} />
    </group>
  )
}

/** One system's lines from all seven branches, joined into a single mesh so they cost one draw. */
function cables(paths: Path[]) {
  const parts = paths.map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => p(i / 23, new THREE.Vector3()))), 44, 0.026, 7))
  const g = mergeGeometries(parts)
  parts.forEach((x) => x.dispose())
  return g
}

/** The records a branch has waiting: small tiles hovering over its three systems. */
function Waiting() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const { festive } = useLook()
  const N = 84
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) ref.current!.setColorAt(i, c.set(tone(SYSTEMS[i % 3][1], festive)))
    ref.current!.instanceColor!.needsUpdate = true
  }, [festive])
  const still = useContext(Still)
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const time = still ? 0 : clock.elapsedTime
    for (let i = 0; i < N; i++) {
      const b = branches[i % 7]
      const a = i * 2.4 + time * 0.35
      o.position.set(b.x + Math.cos(a) * (0.62 + (i % 5) * 0.05), 0.42 + ((i * 0.37) % 1) * 0.75 + Math.sin(time + i) * 0.04, b.z + Math.sin(a) * 0.5)
      o.rotation.set(Math.sin(i) * 0.6, a, Math.cos(i * 1.7) * 0.5)
      o.scale.set(0.13, 0.045, 0.09)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} castShadow frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.35} /></instancedMesh>
}

const WIDE: View = { target: [1.3, 1.4, 0], box: [18.9, 7.4], yaw: 15, pitch: 24 }
/** Small screens travel along the line instead of seeing all of it at once. */
const STOPS: View[] = [
  { target: [-4.3, 0.95, 0.2], box: [6, 6.8], yaw: 20, pitch: 34 },
  { target: [0.98, 1.75, 0], box: [6, 5], yaw: 24, pitch: 14 },
  { target: [TABLE.x, 1.75, 0], box: [5.4, 5], yaw: 12, pitch: 8 },
]

export function FlagshipScene({ progress }: SceneProps) {
  const full = useQuality() === 'full'
  const narrow = useNarrow()
  const still = useContext(Still)
  const none = useRef(0)
  const p = useRef(still ? 0 : -1)
  const clock = useRef(samples.map((_, i) => ((i * 3) % 7) / 7 + 0.06))
  useScrolled(progress, (v) => { p.current = v })
  useFrame((_, dt) => {
    if (!still) clock.current = clock.current.map((t) => (t + Math.min(dt, 0.05) / 17) % 1)
  }, -1)
  const follow = useMemo(() => (): View => {
    const u = THREE.MathUtils.clamp((p.current + 0.24) / 0.46, 0, 1) * 2
    const k = Math.min(1, Math.floor(u))
    const e = ease(u - k, 0.12, 0.88)
    const mix = (a: number, b: number) => a + (b - a) * e
    const [a, b] = [STOPS[k], STOPS[k + 1]]
    return { target: [0, 1, 2].map((n) => mix(a.target[n], b.target[n])) as View['target'], box: [mix(a.box[0], b.box[0]), mix(a.box[1], b.box[1])], yaw: mix(a.yaw, b.yaw), pitch: mix(a.pitch, b.pitch) }
  }, [])
  const feeds = useMemo(() => branches.flatMap((b, i) => [0, 1, 2].map((s): Path => curve([
    [b.x + 0.4, 0.42 + s * 0.2, b.z + (s - 1) * 0.12],
    [b.x + 1.5, 0.5 + s * 0.2 + ((i * 3 + s) % 4) * 0.08, b.z * 0.92 + (s - 1) * 0.16],
    [-2.4, 0.72 + s * 0.12, b.z * 0.24 + (s - 1) * 0.05],
    [GATE(0) + 0.1, 0.84 + s * 0.1, b.z * 0.1],
    [GATE(1), 0.88 + s * 0.05, b.z * 0.05],
  ]))), [])
  const out = useMemo(() => curve([[GATE(1), 0.92, 0], [GATE(3), 0.92, 0], [3.8, 0.72, 0.05], [4.5, 0.3, 0.1], [5.3, 0.12, 0.1]]), [])
  // The cards' x positions decide when each step lights up; this mirrors their straight run.
  const runs = useMemo(() => samples.map((_, i): Path => curve([
    [branches[i].x + 0.1, 0, 0], [branches[i].x + 1.4, 0, 0], [-2.5, 0, 0], [GATE(0), 0, 0], [GATE(1.5), 0, 0], [GATE(3), 0, 0], [3.95, 0, 0], [TABLE.x - TABLE.w / 2 + 0.15, 0, 0],
  ])), [])
  return (
    <>
      <Studio reach={9.5} />
      <ProductCamera key={narrow ? 'narrow' : 'wide'} view={narrow ? STOPS[1] : WIDE} follow={narrow ? follow : undefined} progress={narrow ? none : progress} sway={0.6} />
      {branches.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <Grow progress={progress} delay={i * 0.04}>
            <RoundedBox args={[1.05, 0.26, 0.86]} radius={0.06} position={[0, 0.13, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
            {SYSTEMS.map(([n, c], s) => <RoundedBox key={n} args={[0.72, 0.15, 0.56]} radius={0.05} position={[(((i + s) % 3) - 1) * 0.05, 0.35 + s * 0.18, 0]} castShadow receiveShadow><Porcelain color={c} /></RoundedBox>)}
          </Grow>
          <Tag text={`Branch ${i + 1}`} size={0.165} position={[-0.42, 1.12, 0]} stem={0.26} />
        </group>
      ))}
      <Waiting />
      {SYSTEMS.map(([n, c], s) => <Tag key={n} text={n} dot={c} size={0.165} position={narrow ? [branches[6].x + 1.75, 0.75 - s * 0.46, branches[6].z + 0.6] : [branches[6].x - 1.5, 0.95 - s * 0.38, branches[6].z + 0.5]} />)}
      {SYSTEMS.map(([n, c], s) => <Shape key={n} make={() => cables(feeds.filter((_, i) => i % 3 === s))}><Paint color={c} /></Shape>)}
      <Beads paths={feeds} count={full ? 60 : 30} speed={0.08} size={0.04} lift={0.05} spread={0.03} />

      <Shape make={() => tile(5.3, 2.9, 0.22, 0.28, 0.05)} position-x={GATE(1.5)}><Porcelain /></Shape>
      {STEPS.map((s, i) => <Step key={s} i={i} clock={clock} paths={runs} />)}
      {samples.map((_, i) => <Card key={i} i={i} clock={clock} />)}
      <Ribbon path={out} colors={['#cfe2fd', palette.blue, '#7fb0fb', palette.sky]} section={(t) => [0.45 + t * 0.75, 0.03, 0]} segments={90} repeat={1.4} />

      <RoundedBox args={[TABLE.w + 0.3, 0.22, 1.5]} radius={0.08} position={[TABLE.x, 0.11, TABLE.z]} castShadow receiveShadow><Porcelain /></RoundedBox>
      <group position={[TABLE.x, 0.2, TABLE.z]} rotation={[-0.1, 0.14, 0]}>
        <Shape make={() => gate(TABLE.w, TABLE.h - 0.15, { y: 0, r: 0 }, 0.16, 0.24)}><Porcelain color="#fbfcfe" /></Shape>
        <mesh position={[0, 0.05, -0.12]}><boxGeometry args={[1.2, 0.1, 0.3]} /><Metal /></mesh>
        <Row head cells={['Branch', 'Source', 'Date', 'Course']} y={2.74} shown={() => ease(p.current, -0.7, -0.45)} />
        {samples.map((s, i) => (
          <Row key={i} cells={[`Branch ${i + 1}`, s.source, s.date, s.course]} y={rowY(i)} shown={() => ease(p.current, -0.6 + i * 0.05, -0.38 + i * 0.05)}
            lit={() => { const t = clock.current[i]; return t > 0.93 ? (t - 0.93) / 0.07 : Math.max(0, 1 - t * 9) }} />
        ))}
      </group>
      <Tag text="One central dataset" dot={palette.blue} position={[TABLE.x, 3.95, 0]} stem={0.45} />
    </>
  )
}
