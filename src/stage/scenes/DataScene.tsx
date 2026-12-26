import { useContext, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { curve, extrude, gate, sweep, type Path } from '../geometry'
import { Glass, GlassEdge, Metal, Paint, Porcelain, tone, useLook, Satin, Still, palette, useQuality } from '../materials'
import { Beads, Label, Pipe, Ribbon, Shape } from '../parts'
import { ProductCamera, Studio, type View } from '../Studio'
import type { SceneProps } from '../types'

export const STATIONS = [
  { label: 'Sources', x: -7.3 }, { label: 'Ingestion', x: -4.5 }, { label: 'Cleaning', x: -2.6 }, { label: 'Transformation', x: -0.5 },
  { label: 'Validation', x: 1.7 }, { label: 'Central datasets', x: 3.7 }, { label: 'Analytics', x: 5.8 }, { label: 'Insights', x: 7.8 },
]
const H = 1.15
/** Gates stand at an angle to the belt, so their openings face the viewer. */
const TURN = Math.PI / 2 - 0.62
const SYSTEMS = [palette.blue, palette.cyan, palette.lavender]
const step = THREE.MathUtils.smoothstep

/** The shared belt after ingestion: wavy while raw, level once cleaned. */
const belt = (lane: number): Path => (t, out) => {
  const x = -4.5 + t * 8.2
  const raw = 1 - step(x, -3.1, -2.2)
  return out.set(x, H + Math.sin(x * 5 + lane * 2) * 0.1 * raw, lane * 0.17 + Math.cos(x * 4.2 + lane * 3) * 0.09 * raw)
}

const branchZ = (b: number) => (b - 3) * 0.92
const feeds = Array.from({ length: 7 }, (_, b) => curve([
  [-7.05, 0.72, branchZ(b)], [-6.35, 0.72 + ((b * 7) % 3) * 0.06, branchZ(b) * 0.96], [-5.5, H, branchZ(b) * 0.42], [-4.85, H, branchZ(b) * 0.1], [-4.4, H, branchZ(b) * 0.07],
]))

/** The path of the traced record, measured in stations. */
const trace = curve([[-7.05, 0.95, 0.92], [-5.6, 1.35, 0.5], [-4.5, H + 0.26, 0], [-2.6, H + 0.26, 0], [-0.5, H + 0.26, 0], [1.7, H + 0.26, 0], [3.7, 1.5, 0], [5.8, 2.15, 0.1], [7.8, 1.72, 0]], 0.4)

function Record({ active }: { active: number }) {
  const ref = useRef<THREE.Group>(null)
  const still = useContext(Still)
  const { festive } = useLook()
  const blue = useMemo(() => new THREE.Color(tone('#2f78f3', festive)), [festive])
  const at = useRef(active)
  const rough = useRef<THREE.Mesh>(null)
  const clean = useRef<THREE.Mesh>(null)
  const ring = useRef<THREE.Mesh>(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  const rock = useMemo(() => {
    const g = new THREE.DodecahedronGeometry(0.2, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const k = 1 + Math.sin(p.getX(i) * 61 + p.getY(i) * 47 + p.getZ(i) * 53) * 0.17
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k)
    }
    g.computeVertexNormals()
    return g
  }, [])
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.05)
    at.current = still ? active : at.current + THREE.MathUtils.clamp(active - at.current, -d * 0.75, d * 0.75)
    // The path has one extra bend between the first two stations.
    trace(at.current < 1 ? at.current / 4 : (at.current + 1) / 8, v)
    ref.current!.position.copy(v)
    if (!still) ref.current!.rotation.y = s.clock.elapsedTime * 0.5
    const c = step(at.current, 1.5, 2.1)
    rough.current!.scale.setScalar(Math.max(0.001, 1 - c))
    clean.current!.scale.setScalar(Math.max(0.001, c * (1 + 0.15 * step(at.current, 2.6, 3))))
    ring.current!.scale.setScalar(Math.max(0.001, step(at.current, 3.6, 4)))
    ;(clean.current!.material as THREE.MeshPhysicalMaterial).color.set('#dfeaf8').lerp(blue, step(at.current, 2.5, 3))
  })
  return (
    <group ref={ref}>
      <mesh ref={rough} geometry={rock} castShadow><meshPhysicalMaterial color="#f0a36b" roughness={0.5} flatShading /></mesh>
      <mesh ref={clean} castShadow><boxGeometry args={[0.27, 0.27, 0.27]} /><meshPhysicalMaterial color="#3b82f6" roughness={0.2} clearcoat={1} /></mesh>
      <mesh ref={ring} rotation-x={Math.PI / 2}><torusGeometry args={[0.31, 0.025, 16, 60]} /><Metal roughness={0.1} /></mesh>
    </group>
  )
}

const Base = ({ x, w = 1.15, d = 1.7 }: { x: number; w?: number; d?: number }) => (
  <RoundedBox args={[w, 0.18, d]} radius={0.06} position={[x, 0.09, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
)

export function DataScene({ progress, active = -1 }: SceneProps) {
  const full = useQuality() === 'full'
  const tracing = active >= 0
  // Phones look along the line at an angle instead of straight across it.
  const narrow = useThree((s) => s.size.width / s.size.height < 1.7)
  const view: View = tracing
    ? { target: [STATIONS[active].x + (active === 0 ? 0.6 : 0), active === 0 ? 0.7 : 0.95, 0.1], box: [6.2, 4], yaw: active < 1 ? 24 : 18, pitch: active === 0 ? 27 : 17 }
    : narrow ? { target: [0.5, 0.75, 0], box: [14.2, 7.4], yaw: 40, pitch: 27 }
    : { target: [0.1, 0.7, 0.3], box: [20.6, 5.8], yaw: 6, pitch: 23 }
  const lanes = useMemo(() => [-1.5, -0.5, 0.5, 1.5].map(belt), [])
  const comb = useMemo(() => () => {
    const s = new THREE.Shape()
    s.absarc(0, 0, 0.74, 0, Math.PI * 2, false)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.145
      const h = Math.sqrt(0.6 ** 2 - x * x)
      if (h < 0.1) continue
      const hole = new THREE.Path()
      hole.moveTo(x - 0.045, -h).lineTo(x - 0.045, h).lineTo(x + 0.045, h).lineTo(x + 0.045, -h).closePath()
      s.holes.push(hole)
    }
    return extrude(s, 0.1, 0.015)
  }, [])

  return (
    <>
      <Studio reach={11} shadow={0.18} />
      <ProductCamera view={view} progress={progress} sway={tracing ? 0.5 : 0.7} />

      {/* Seven branches, each with its own ERP, CRM and Tally-related records. */}
      {feeds.map((f, b) => (
        <group key={b}>
          <group position={[-7.55, 0, branchZ(b)]}>
            <RoundedBox args={[1, 0.5, 0.7]} radius={0.07} position={[0, 0.25, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
            {SYSTEMS.map((c, i) => (
              <RoundedBox key={c} args={[0.2, 0.22 + ((b * 5 + i * 3) % 4) * 0.09, 0.46]} radius={0.04} position={[-0.29 + i * 0.29, 0.6 + ((b * 5 + i * 3) % 4) * 0.045, 0]} castShadow><Porcelain color={c} /></RoundedBox>
            ))}
          </group>
          <Ribbon path={f} colors={[SYSTEMS[b % 3], '#a9cbfb']} section={() => [0.15, 0.03, 0.3]} segments={90} repeat={0.8} />
        </group>
      ))}

      {/* Ingestion: one collar that every stream has to enter. */}
      <Base x={-4.5} />
      <mesh position={[-4.5, H, 0]} rotation-y={TURN} castShadow><torusGeometry args={[0.72, 0.13, 32, 90]} /><Porcelain /></mesh>
      <mesh position={[-4.57, H, 0.1]} rotation-y={TURN}><torusGeometry args={[0.6, 0.035, 20, 90]} /><Metal roughness={0.12} /></mesh>

      {/* Cleaning: a fine comb. */}
      <Base x={-2.6} />
      <Shape make={comb} position={[-2.6, H, 0]} rotation-y={TURN}><Porcelain /></Shape>
      <mesh position={[-2.6, 0.3, 0]} castShadow><cylinderGeometry args={[0.06, 0.06, 0.4, 20]} /><Metal /></mesh>

      {/* Transformation: three frames, each turned a little further. */}
      <Base x={-0.5} w={1.8} />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[-1.05 + i * 0.55, H, 0]} rotation={[0, TURN, i * Math.PI / 12]}>
          <Shape make={() => { const g = gate(1.42, 1.42, { y: 0.71, r: 0.46 }, 0.1, 0.18); g.translate(0, -0.71, 0); return g }} castShadow={!full}>
            <Glass attach="material-0" tint="#c9e2fc" density={1.6} /><GlassEdge tint="#6ea6f8" />
          </Shape>
        </group>
      ))}

      {/* Validation: a gate with a lit threshold. */}
      <Base x={1.7} />
      <group position={[1.7, 0.18, 0]} rotation-y={TURN}>
        <Shape make={() => gate(1.5, 1.95, { y: H - 0.18, r: 0.5 }, 0.26, 0.2)}><Porcelain /></Shape>
        <mesh position={[0, H - 0.18, 0]}><torusGeometry args={[0.5, 0.03, 16, 80]} /><Paint color="#3b82f6" glow={0.7} /></mesh>
      </group>

      {/* Central datasets: ordered plates inside one glass vessel. */}
      <mesh position={[3.7, 0.09, 0]} castShadow receiveShadow><cylinderGeometry args={[1.02, 1.05, 0.18, 72]} /><Porcelain /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[3.7, 0.36 + i * 0.3, 0]} castShadow receiveShadow><cylinderGeometry args={[0.6, 0.6, 0.13, 64]} /><Porcelain color={['#ffffff', '#cfe2fd', '#8bb6fa', '#cfe2fd', '#ffffff'][i]} /></mesh>
      ))}
      <mesh position={[3.7, 1.08, 0]}><cylinderGeometry args={[0.86, 0.86, 1.8, 72]} /><Glass tint="#cbe8f8" thickness={0.5} density={2.6} /></mesh>
      <mesh position={[3.7, 2, 0]} castShadow><cylinderGeometry args={[0.92, 0.92, 0.09, 72]} /><Metal roughness={0.24} /></mesh>

      {/* Analytics: measured columns. */}
      <Base x={5.8} w={1.7} d={1.3} />
      {[0.55, 0.95, 0.8, 1.3].map((h, i) => (
        <RoundedBox key={i} args={[0.25, h, 0.6]} radius={0.045} position={[5.24 + i * 0.37, 0.18 + h / 2, 0]} castShadow receiveShadow><Porcelain color={['#ffffff', palette.cyan, '#ffffff', palette.blue][i]} /></RoundedBox>
      ))}

      {/* Insights: a lens on a stand. */}
      <mesh position={[7.8, 0.09, 0]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.75, 0.18, 64]} /><Porcelain /></mesh>
      <mesh position={[7.8, 0.52, 0]} castShadow><cylinderGeometry args={[0.055, 0.055, 0.7, 20]} /><Metal /></mesh>
      <group position={[7.8, 1.55, 0]} rotation-y={0.35}>
        <mesh castShadow><torusGeometry args={[0.72, 0.065, 28, 90]} /><Metal roughness={0.12} /></mesh>
        <mesh scale={[1, 1, 0.18]}><sphereGeometry args={[0.69, 48, 32]} /><Glass tint="#bfe0fb" thickness={0.6} density={1.2} /></mesh>
      </group>

      {/* The belt, then the two hand-offs. */}
      <Belt lanes={lanes} />
      <Pipe points={[[4.6, 0.62, 0.42], [5.0, 0.62, 0.42]]} r={0.04} color={palette.blue} />
      <Pipe points={[[6.65, 0.62, 0.3], [7.25, 0.62, 0.3], [7.25, 0.62, 0]]} r={0.04} color={palette.blue} bend={0.12} />
      <Beads paths={[...feeds, ...lanes, ...lanes]} count={full ? 90 : 46} speed={0.07} size={0.04} lift={0.05} spread={0.06} />
      {tracing && <Record active={active} />}

      {STATIONS.map((s, i) => (
        <Label key={s.label} floor text={s.label} size={0.24} weight={active === i ? 700 : 600} color={active === i ? '#2563eb' : '#475569'} position={[s.x + (i === 0 ? 0.1 : 0), 0.004, i === 0 ? 3.55 : 1.35]} rotation-x={-Math.PI / 2} />
      ))}
    </>
  )
}

/** Four lanes of colour that untangle, turn and arrive level. */
function Belt({ lanes }: { lanes: Path[] }) {
  return lanes.map((p, i) => (
    <Shape key={i} make={() => sweep(p, () => [0.145, 0.035, 0], 170)}>
      <Satin color={[palette.blue, palette.cyan, '#eef5ff', palette.lavender][i]} repeat={2} />
    </Shape>
  ))
}
