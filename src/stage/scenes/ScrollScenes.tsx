import { useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { curve, tile } from '../geometry'
import { Glass, GlassEdge, Metal, Paint, Porcelain, palette } from '../materials'
import { Beads, ease, Label, Ribbon, Shape, useScrolled } from '../parts'
import { ProductCamera, Studio } from '../Studio'
import type { SceneProps } from '../types'

const Pins = ({ color, n = 5 }: { color: string; n?: number }) => (
  <>{Array.from({ length: n * n }, (_, i) => {
    const x = (i % n) - (n - 1) / 2
    const z = Math.floor(i / n) - (n - 1) / 2
    return (i * 7) % 4 === 0 ? null : <RoundedBox key={i} args={[0.32, 0.1, 0.32]} radius={0.04} position={[x * 0.48, 0.13, z * 0.48]} castShadow receiveShadow><Porcelain color={(i * 5) % 3 === 0 ? color : '#ffffff'} /></RoundedBox>
  })}</>
)

/** Architecture closing into one system: six plates that draw together as you scroll. */
export function CoreScene({ progress }: SceneProps) {
  const plates = useRef<(THREE.Group | null)[]>([])
  const all = useRef<THREE.Group>(null)
  useScrolled(progress, (p) => {
    const open = 0.1 + 0.62 * (1 - ease(p, -0.75, 0.45))
    plates.current.forEach((g, i) => {
      if (!g) return
      g.position.y = 0.3 + i * (0.2 + open)
      g.rotation.y = (i - 2.5) * 0.2 * (1 - ease(p, -0.75, 0.3))
    })
    all.current!.rotation.y = p * 0.9
  })
  return (
    <>
      <Studio reach={6} />
      <ProductCamera view={{ target: [0, 1.9, 0], box: [7.1, 6.2], yaw: 38, pitch: 24 }} progress={progress} />
      <group ref={all}>
        <Shape make={() => tile(3.7, 3.7, 0.2, 0.35, 0.05)}><Porcelain /></Shape>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} ref={(o) => { plates.current[i] = o }}>
            {i % 2 ? (
              <Shape make={() => tile(3, 3, 0.12, 0.3, 0.03)} castShadow={false}><Glass attach="material-0" tint="#c9e2fc" /><GlassEdge tint={i === 3 ? '#a99bff' : '#6ea6f8'} /></Shape>
            ) : (
              <><Shape make={() => tile(3, 3, 0.12, 0.3, 0.03)}><Porcelain /></Shape>{i < 5 && <Pins color={[palette.blue, '', palette.cyan, '', palette.lavender][i]} />}</>
            )}
            {i === 5 && <mesh position-y={0.17} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.72, 0.075, 28, 90]} /><Metal roughness={0.12} /></mesh>}
          </group>
        ))}
      </group>
    </>
  )
}

const STEPS = [{ year: '2023', h: 0.55 }, { year: '2024', h: 1.15 }, { year: '2025', h: 1.8 }, { year: '2026', h: 2.5 }]
const stepX = (i: number) => (i - 1.5) * 1.75

/** Four years as four steps. The marker climbs them with the scroll. */
export function ClimbScene({ progress }: SceneProps) {
  const steps = useRef<(THREE.Group | null)[]>([])
  const ball = useRef<THREE.Mesh>(null)
  useScrolled(progress, (p) => {
    STEPS.forEach((_, i) => steps.current[i]?.scale.setY(Math.max(0.001, ease(p, -0.85 + i * 0.1, -0.45 + i * 0.1))))
    const at = THREE.MathUtils.clamp((p + 0.42) / 0.62, 0, 1) * 3
    const i = Math.min(2, Math.floor(at))
    const f = at - i
    const t = ease(f, 0.15, 0.85)
    const rise = THREE.MathUtils.lerp(STEPS[i].h, STEPS[i + 1].h, t) + Math.sin(t * Math.PI) * 0.75
    ball.current!.position.set(THREE.MathUtils.lerp(stepX(i), stepX(i + 1), t), rise + 0.34, 0)
    ball.current!.rotation.z = -at * 2.4
  })
  const trail = useMemo(() => curve([[-5.6, 0.05, 1.7], [-3.4, 0.05, 1.5], [0, 0.05, 1.75], [3.2, 0.05, 1.45], [6, 0.05, 1.9]]), [])
  return (
    <>
      <Studio reach={7} />
      <ProductCamera view={{ target: [0, 1.4, 0.2], box: [8.6, 5], yaw: -20, pitch: 17 }} progress={progress} sway={1.4} />
      {STEPS.map((s, i) => (
        <group key={s.year} position-x={stepX(i)}>
          <group ref={(o) => { steps.current[i] = o }}>
            <RoundedBox args={[1.68, s.h, 1.9]} radius={0.08} position-y={s.h / 2} castShadow receiveShadow><Porcelain color={['#ffffff', '#eef5ff', '#dbe9fd', '#8bb6fa'][i]} /></RoundedBox>
            <Label text={s.year} size={0.34} weight={600} color={i === 3 ? '#ffffff' : '#475569'} position={[0, Math.max(0.3, s.h - 0.36), 0.957]} />
          </group>
        </group>
      ))}
      <mesh ref={ball} castShadow><torusGeometry args={[0.24, 0.095, 28, 64]} /><Metal roughness={0.1} color="#e6ebf3" /></mesh>
      <Ribbon path={trail} colors={[palette.lavender, palette.cyan, palette.blue]} section={() => [0.34, 0.03, 0]} segments={120} />
    </>
  )
}

/** Three rings that start at odds and turn until they share one plane. */
export function AlignScene({ progress }: SceneProps) {
  const rings = useRef<(THREE.Group | null)[]>([])
  const core = useRef<THREE.Mesh>(null)
  useScrolled(progress, (p, time) => {
    const off = 1 - ease(p, -0.7, 0.55)
    const start = [[1.5, 0.5], [-1.3, 1.3], [0.9, -1.7]]
    rings.current.forEach((g, i) => g?.rotation.set(start[i][0] * off * 1.7, start[i][1] * off * 1.7 + 0.35, 0))
    core.current!.rotation.set(0.6 * off, p * 2 + time * 0.15, 0.6 * off)
  })
  const orbit = useMemo(() => (t: number, o: THREE.Vector3) => o.set(Math.cos(t * 6.283) * 1.42, Math.sin(t * 6.283) * 1.42, 0), [])
  return (
    <>
      <Studio reach={5} />
      <ProductCamera view={{ target: [0, 2.05, 0], box: [5.4, 5.4], yaw: 8, pitch: 9 }} progress={progress} />
      <mesh position-y={0.1} castShadow receiveShadow><cylinderGeometry args={[1.15, 1.2, 0.2, 80]} /><Porcelain /></mesh>
      <mesh position-y={0.24} castShadow><cylinderGeometry args={[0.09, 0.14, 0.3, 24]} /><Metal /></mesh>
      <group position-y={2.3}>
        <group ref={(o) => { rings.current[0] = o }}><mesh castShadow><torusGeometry args={[1.82, 0.12, 32, 140]} /><Porcelain /></mesh></group>
        <group ref={(o) => { rings.current[1] = o }}>
          <mesh castShadow><torusGeometry args={[1.42, 0.075, 28, 130]} /><Paint color={palette.blue} /></mesh>
          <Beads paths={[orbit]} count={7} speed={0.06} size={0.13} lift={0} spread={0} />
        </group>
        <group ref={(o) => { rings.current[2] = o }}><mesh castShadow><torusGeometry args={[1.04, 0.075, 28, 120]} /><Metal roughness={0.1} /></mesh></group>
        <mesh ref={core} castShadow><boxGeometry args={[0.62, 0.62, 0.62]} /><Glass tint="#a99bff" thickness={0.7} density={1.1} /></mesh>
      </group>
    </>
  )
}
