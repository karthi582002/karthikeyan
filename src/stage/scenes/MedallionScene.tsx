import { useLayoutEffect, useMemo, useRef } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { curve, extrude, tile } from '../geometry'
import { Glass, Porcelain, useQuality } from '../materials'
import { Beads, Ease, Grow, Label, Ribbon, Shape } from '../parts'
import { ProductCamera, Studio } from '../Studio'
import type { SceneProps } from '../types'

const W = 2.9
const LAYERS = [
  { name: 'Bronze', x: -3.25, h: 0.55, metal: '#eab28c', rough: 0.34, z: 0.35 },
  { name: 'Silver', x: 0, h: 1.35, metal: '#e3e9f1', rough: 0.2, z: 0 },
  { name: 'Gold', x: 3.25, h: 2.15, metal: '#f7dc98', rough: 0.22, z: -0.35 },
]
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 3.3) * 43758.5; return s - Math.floor(s) }

/** Raw records: every chip a different size, angle and tone. */
function Chips() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const N = 58
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color()
    for (let i = 0; i < N; i++) {
      e.set((hash(i + 9) - 0.5) * 0.7, hash(i) * 6, (hash(i + 5) - 0.5) * 0.7)
      m.compose(new THREE.Vector3((hash(i + 20) - 0.5) * 1.95, 0.07 + hash(i + 70) * 0.16, (hash(i + 40) - 0.5) * 1.95), q.setFromEuler(e), new THREE.Vector3(0.16 + hash(i + 60) * 0.26, 0.05, 0.12 + hash(i + 80) * 0.14))
      ref.current!.setMatrixAt(i, m)
      ref.current!.setColorAt(i, c.set(['#b9703f', '#e3b48f', '#f4e3d5', '#a8643a', '#d79a6c'][i % 5]))
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} castShadow receiveShadow><boxGeometry /><meshPhysicalMaterial roughness={0.35} metalness={0.25} clearcoat={0.4} /></instancedMesh>
}

/** Standardized records: same size, same spacing. */
function Rows() {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    let i = 0
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      m.compose(new THREE.Vector3(-0.8 + c * 0.533, 0.05, -0.88 + r * 0.352), new THREE.Quaternion(), new THREE.Vector3(0.43, 0.08, 0.21))
      ref.current!.setMatrixAt(i++, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[undefined, undefined, 24]} castShadow receiveShadow><boxGeometry /><meshPhysicalMaterial color="#f8fafd" roughness={0.22} metalness={0.2} clearcoat={0.8} /></instancedMesh>
}

/** A star schema: one fact block, four dimensions. */
function Star() {
  const arms: [number, number][] = [[-0.84, -0.84], [0.84, -0.84], [-0.84, 0.84], [0.84, 0.84]]
  return (
    <>
      <RoundedBox args={[0.8, 0.62, 0.8]} radius={0.06} position={[0, 0.31, 0]} castShadow receiveShadow><Porcelain color="#fffaf0" /></RoundedBox>
      <Label text="Fact" size={0.21} color="#7a5a1c" weight={700} position={[0, 0.625, 0]} rotation-x={-Math.PI / 2} />
      {arms.map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x / 2, 0.06, z / 2]} rotation-y={-Math.atan2(z, x)}><boxGeometry args={[1.1, 0.045, 0.05]} /><meshStandardMaterial color="#8c6a28" metalness={0.7} roughness={0.35} /></mesh>
          <RoundedBox args={[0.6, 0.26, 0.6]} radius={0.05} position={[x, 0.13, z]} castShadow receiveShadow><Porcelain color="#fbeecb" /></RoundedBox>
          <Label text="Dim" size={0.15} color="#7a5a1c" weight={700} position={[x, 0.265, z]} rotation-x={-Math.PI / 2} />
        </group>
      ))}
    </>
  )
}
/** A raised, polished lip around each tray. */
const rim = () => {
  const R = W / 2 - 0.07
  const square = (h: number, r: number, S: THREE.Shape | THREE.Path) => S.moveTo(-h + r, -h).lineTo(h - r, -h).quadraticCurveTo(h, -h, h, -h + r).lineTo(h, h - r).quadraticCurveTo(h, h, h - r, h).lineTo(-h + r, h).quadraticCurveTo(-h, h, -h, h - r).lineTo(-h, -h + r).quadraticCurveTo(-h, -h, -h + r, -h)
  const s = new THREE.Shape()
  square(R, 0.26, s)
  const hole = new THREE.Path()
  square(R - 0.13, 0.17, hole)
  s.holes.push(hole)
  const g = extrude(s, 0.16, 0.035)
  g.rotateX(-Math.PI / 2)
  g.translate(0, 0.08, 0)
  return g
}
const contents = [Chips, Rows, Star]

export function MedallionScene({ progress, active = 0, onSelect }: SceneProps) {
  const full = useQuality() === 'full'
  // Records rise from one level to the next.
  const arcs = useMemo(() => [
    curve([[-3.1, 1.15, 0.2], [-2.2, 2.35, 0.1], [-1.1, 2.85, 0], [-0.35, 2.05, 0]]),
    curve([[0.3, 1.95, 0], [1.1, 3.1, -0.1], [2.2, 3.75, -0.25], [3.05, 3.35, -0.35]]),
  ], [])
  return (
    <>
      <Studio reach={8} />
      <ProductCamera view={{ target: [0.1, 1.42, 0], box: [11.2, 6.5], yaw: -13, pitch: 25 }} progress={progress} sway={0.8} />
      {LAYERS.map((l, i) => {
        const Content = contents[i]
        return (
          <Grow key={l.name} progress={progress} delay={i * 0.12} position={[l.x, 0, l.z]} onClick={(e) => { e.stopPropagation(); onSelect?.(i) }}>
            <Shape make={() => tile(W, W, l.h, 0.3, 0.05)}><Porcelain color={['#fbf6f1', '#f3f6fa', '#fdf9ee'][i]} /></Shape>
            <Label text={l.name} size={0.32} weight={600} color={['#94582f', '#56657a', '#8c6a28'][i]} position={[0, l.h / 2, W / 2 + 0.012]} />
            <Ease y={l.h + (active === i ? 0.42 : 0.03)} rate={4.5}>
              <Shape make={() => tile(W - 0.14, W - 0.14, 0.15, 0.26, 0.05)}><meshStandardMaterial color={l.metal} metalness={0.72} roughness={l.rough} /></Shape>
              <Shape make={rim} position-y={0.1}><meshStandardMaterial color={l.metal} metalness={1} roughness={0.16} /></Shape>
              <group position-y={0.15}><Content /></group>
            </Ease>
            <Ease y={l.h + (active === i ? 0.2 : 0.02)} rate={4.5}>
              <Shape make={() => tile(W - 0.4, W - 0.4, 0.06, 0.2, 0.02)}><Glass tint="#d6e9fa" /></Shape>
            </Ease>
          </Grow>
        )
      })}
      {arcs.map((p, i) => <Ribbon key={i} path={p} colors={i ? ['#dfe5ee', '#e6c67e'] : ['#d79a6c', '#dfe5ee']} section={(t) => [0.2, 0.024, Math.sin(t * Math.PI) * 0.5]} segments={90} repeat={0.8} glow={0.35} />)}
      <Beads paths={arcs} count={full ? 22 : 12} speed={0.13} size={0.055} color="#7fb0fb" spread={0.2} />
    </>
  )
}
