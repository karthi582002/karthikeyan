import { useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { extrude, tile, wing, type Path } from '../geometry'
import { Glass, Metal, Porcelain, palette, useQuality } from '../materials'
import { Beads, ease, Ease, Grow, useScrolled, Label, Ribbon, Shape } from '../parts'
import { ProductCamera, Studio } from '../Studio'
import type { SceneProps } from '../types'

const STEP = (Math.PI * 2) / 7
/** Turns the plan so the first few wings face the viewer. */
const OFFSET = -Math.PI * 1.12
const RINGS = [{ r0: 1.02, r1: 1.62, h: 0.95 }, { r0: 1.68, r1: 2.28, h: 0.66 }, { r0: 2.34, r1: 2.94, h: 0.38 }]

/** The ERP as a building: seven separate wings around one database. */
export function ErpScene({ progress, active = 2, onSelect }: SceneProps) {
  const full = useQuality() === 'full'
  const spokes = useMemo(() => Array.from({ length: 7 }, (_, b): Path => (t, o) => {
    const a = -((b + 0.5) * STEP + OFFSET)
    const r = 3.1 - t * 2.4
    return o.set(Math.cos(a) * r, 0.5 + (r < 1.65 ? 0.62 : r < 2.31 ? 0.33 : 0.05), Math.sin(a) * r)
  }), [])
  const shown = useMemo(() => [spokes[active]], [spokes, active])
  return (
    <>
      <Studio reach={6} />
      <ProductCamera view={{ target: [0, 0.42, 0], box: [7.1, 6.3], yaw: 14, pitch: 41 }} progress={progress} />
      <mesh position-y={0.07} castShadow receiveShadow><cylinderGeometry args={[3.2, 3.24, 0.14, 120]} /><Porcelain /></mesh>
      {Array.from({ length: 7 }, (_, b) => {
        const on = b === active
        const mid = -((b + 0.5) * STEP + OFFSET)
        return (
          <Ease key={b} y={on ? 0.32 : 0.14} rate={5}>
            <Grow progress={progress} delay={b * 0.05} onClick={(e) => { e.stopPropagation(); onSelect?.(b) }}>
              {RINGS.map((r, i) => <Shape key={i} make={() => wing(r.r0, r.r1, b * STEP + OFFSET, (b + 1) * STEP + OFFSET, r.h, 0.06)}><Porcelain color={on ? ['#7ed3ec', '#5b97f8', '#3b82f6'][i] : '#fbfcfe'} /></Shape>)}
              <Label text={`${b + 1}`} size={0.32} weight={700} color={on ? '#ffffff' : '#6b7a90'} position={[Math.cos(mid + 0.17) * 2.64, 0.386, Math.sin(mid + 0.17) * 2.64]} rotation-x={-Math.PI / 2} />
            </Grow>
          </Ease>
        )
      })}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.3 + i * 0.34, 0]} castShadow receiveShadow><cylinderGeometry args={[0.72, 0.72, 0.28, 72]} /><Porcelain color={i % 2 ? '#dceeff' : '#ffffff'} /></mesh>)}
      <mesh position={[0, 1.5, 0]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.66, 0.04, 20, 80]} /><Metal /></mesh>
      <Beads key={active} paths={shown} count={full ? 12 : 8} speed={0.16} size={0.07} lift={0.2} spread={0} />
    </>
  )
}

/** CodeCatalyst: a question leaves the phone, passes the AI service and the data store, and returns. */
export function CatalystScene({ progress }: SceneProps) {
  const full = useQuality() === 'full'
  const loop = useMemo((): Path => {
    const c = new THREE.CatmullRomCurve3([[-1.35, 2.0, 0.6], [0.1, 3.25, 0.9], [1.75, 3.0, 0.2], [2.5, 1.9, -0.3], [1.95, 0.95, 0.35], [0.5, 0.75, 1.35], [-0.9, 1.0, 1.15]].map((p) => new THREE.Vector3(...(p as [number, number, number]))), true, 'catmullrom', 0.6)
    return (t, o) => c.getPoint(((t % 1) + 1) % 1, o)
  }, [])
  const gem = useRef<THREE.Group>(null)
  const handset = useRef<THREE.Group>(null)
  // The phone turns to face you as the stone rotates.
  useScrolled(progress, (p) => {
    gem.current!.rotation.set(p * 0.8, p * 2.2, 0)
    handset.current!.rotation.y = 0.24 - p * 0.75
    handset.current!.position.y = 0.32 + (1 - ease(p, -0.8, -0.3)) * 0.9
  })
  const phone = useMemo(() => () => {
    const s = new THREE.Shape()
    const w = 1.72, h = 3.4, r = 0.3
    s.moveTo(-w / 2 + r, 0).lineTo(w / 2 - r, 0).quadraticCurveTo(w / 2, 0, w / 2, r).lineTo(w / 2, h - r).quadraticCurveTo(w / 2, h, w / 2 - r, h).lineTo(-w / 2 + r, h).quadraticCurveTo(-w / 2, h, -w / 2, h - r).lineTo(-w / 2, r).quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0)
    return extrude(s, 0.2, 0.05)
  }, [])
  const bubbles: [number, number, number, string][] = [[-0.16, 2.72, 0.98, '#eef3fa'], [0.2, 2.24, 0.9, palette.blue], [-0.1, 1.62, 1.1, '#eef3fa'], [0.3, 1.02, 0.7, palette.blue]]
  return (
    <>
      <Studio reach={6} />
      <ProductCamera view={{ target: [0.25, 1.85, 0], box: [6.4, 5.6], yaw: 19, pitch: 12 }} progress={progress} sway={1.3} />
      <group ref={handset} position={[-1.35, 0.32, -0.2]} rotation={[-0.09, 0.24, 0]}>
        <Shape make={phone}><Metal color="#eef2f7" roughness={0.3} /></Shape>
        <Shape make={() => { const g = tile(1.52, 3.2, 0.03, 0.22, 0.01); g.rotateX(Math.PI / 2); return g }} position={[0, 1.7, 0.095]} castShadow={false}><Porcelain color="#ffffff" /></Shape>
        {bubbles.map(([x, y, w, c], i) => <RoundedBox key={i} args={[w, i === 2 ? 0.5 : 0.3, 0.09]} radius={0.044} position={[x, y, 0.17]} castShadow><Porcelain color={c} /></RoundedBox>)}
        <RoundedBox args={[1.24, 0.2, 0.05]} radius={0.024} position={[0, 0.34, 0.14]}><Porcelain color="#e7ecf3" /></RoundedBox>
      </group>
      <RoundedBox args={[2.5, 0.32, 1.25]} radius={0.09} position={[-1.35, 0.16, -0.2]} castShadow receiveShadow><Porcelain /></RoundedBox>
      {/* AI service: a cut stone. */}
      <group ref={gem} position={[1.85, 2.95, -0.1]}>
      <mesh rotation={[0.3, 0.5, 0.1]} castShadow={!full}><icosahedronGeometry args={[0.74, 0]} /><Glass tint="#a99bff" thickness={0.9} density={1.5} /></mesh>
      <mesh rotation={[1.2, 0.3, 0]} castShadow><torusGeometry args={[1.02, 0.03, 16, 90]} /><Metal roughness={0.14} /></mesh>
      </group>
      {/* Data store. */}
      <group position={[1.85, 0, -0.1]}>
        <mesh position-y={0.09} castShadow receiveShadow><cylinderGeometry args={[1, 1.03, 0.18, 72]} /><Porcelain /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position-y={0.36 + i * 0.33} castShadow receiveShadow><cylinderGeometry args={[0.7, 0.7, 0.27, 72]} /><Porcelain color={['#ffffff', palette.cyan, '#ffffff'][i]} /></mesh>)}
      </group>
      <Ribbon path={loop} colors={[palette.blue, palette.lavender, palette.lavender, palette.cyan, palette.blue]} section={() => [0.24, 0.035, 0.5]} up={[0, 0, 1]} segments={240} repeat={3} />
      <Beads paths={[loop]} count={full ? 18 : 10} speed={0.07} size={0.055} />
    </>
  )
}
