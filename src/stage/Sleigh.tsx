import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { extrude } from './geometry'

const M = ({ c, r = 0.62, metal = 0, glow = 0 }: { c: string; r?: number; metal?: number; glow?: number }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={metal} emissive={c} emissiveIntensity={glow} />
)
const tube = (pts: [number, number, number][], r: number, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 10)

const COAT = '#b8804f'
const DARK = '#7d5230'
const CREAM = '#f1dfc8'

/** One reindeer facing +x. Its legs gallop on a phase of their own. */
function Reindeer({ phase, lead = false, ...place }: { phase: number; lead?: boolean; position: [number, number, number] }) {
  const body = useRef<THREE.Group>(null)
  const legs = useRef<(THREE.Group | null)[]>([])
  const shins = useRef<(THREE.Group | null)[]>([])
  const antler = useMemo(() => [
    tube([[0, 0, 0], [-0.05, 0.22, 0.09], [0.02, 0.44, 0.19], [0.13, 0.58, 0.22]], 0.026),
    tube([[-0.04, 0.2, 0.085], [0.09, 0.3, 0.13], [0.2, 0.33, 0.13]], 0.021, 20),
    tube([[-0.01, 0.38, 0.17], [-0.12, 0.5, 0.23], [-0.13, 0.6, 0.25]], 0.02, 20),
  ], [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 9.5 + phase
    body.current!.position.y = Math.sin(t) * 0.09
    body.current!.rotation.z = Math.cos(t) * 0.06
    legs.current.forEach((g, i) => {
      const s = t + (i < 2 ? 0 : 2.5) + (i % 2) * 0.5
      g!.rotation.z = Math.sin(s) * 0.75 + (i < 2 ? 0.2 : -0.1)
      shins.current[i]!.rotation.z = -0.55 - Math.cos(s) * 0.5
    })
  })
  return (
    <group {...place}>
      <group ref={body}>
        <mesh position={[0, 1, 0]} rotation-z={Math.PI / 2} scale={[1, 1, 0.88]}><capsuleGeometry args={[0.27, 0.72, 10, 24]} /><M c={COAT} /></mesh>
        <mesh position={[0.02, 0.9, 0]} rotation-z={Math.PI / 2} scale={[0.9, 1, 0.76]}><capsuleGeometry args={[0.24, 0.6, 8, 20]} /><M c={CREAM} /></mesh>
        <mesh position={[0.56, 1.3, 0]} rotation-z={-0.62}><capsuleGeometry args={[0.145, 0.42, 8, 18]} /><M c={COAT} /></mesh>
        <group position={[0.77, 1.62, 0]} rotation-z={-0.22}>
          <mesh scale={[1.18, 0.95, 0.88]}><sphereGeometry args={[0.2, 24, 18]} /><M c={COAT} /></mesh>
          <mesh position={[0.2, -0.05, 0]} scale={[1.3, 0.86, 0.9]}><sphereGeometry args={[0.125, 20, 16]} /><M c={CREAM} /></mesh>
          <mesh position={[0.36, -0.02, 0]}><sphereGeometry args={[lead ? 0.075 : 0.045, 18, 14]} /><M c={lead ? '#ff3b3b' : '#33241a'} glow={lead ? 0.9 : 0} r={0.3} /></mesh>
          {[1, -1].map((s) => (
            <group key={s}>
              <mesh position={[0.1, 0.055, s * 0.155]}><sphereGeometry args={[0.028, 12, 10]} /><M c="#1f1710" r={0.2} /></mesh>
              <mesh position={[-0.1, 0.13, s * 0.19]} rotation={[s * 0.9, 0, 0.5]} scale={[0.5, 1, 0.35]}><sphereGeometry args={[0.12, 14, 10]} /><M c={COAT} /></mesh>
              <group position={[-0.02, 0.15, s * 0.07]} scale={[1, 1, s]}>{antler.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={DARK} roughness={0.7} side={THREE.DoubleSide} /></mesh>)}</group>
            </group>
          ))}
        </group>
        <mesh position={[0.44, 1.14, 0]} rotation={[0, Math.PI / 2, 0.55]} scale={[0.86, 1, 1]}><torusGeometry args={[0.235, 0.042, 12, 40]} /><M c="#c4303c" /></mesh>
        <mesh position={[0.6, 0.93, 0]}><sphereGeometry args={[0.075, 18, 14]} /><M c="#f2bc45" metal={0.75} r={0.25} glow={0.12} /></mesh>
        <mesh position={[0, 1, 0]} rotation-y={Math.PI / 2} scale={[0.92, 1.02, 1]}><torusGeometry args={[0.275, 0.034, 10, 40]} /><M c="#c4303c" /></mesh>
        <mesh position={[-0.66, 1.12, 0]} rotation-z={0.7} scale={[0.6, 1, 0.6]}><sphereGeometry args={[0.13, 14, 12]} /><M c="#fffaf2" /></mesh>
        {([[0.36, 0.13], [0.36, -0.13], [-0.4, 0.13], [-0.4, -0.13]] as const).map(([x, z], i) => (
          <group key={i} position={[x, 0.84, z]} ref={(o) => { legs.current[i] = o }}>
            <mesh position-y={-0.2}><capsuleGeometry args={[0.07, 0.3, 6, 12]} /><M c={COAT} /></mesh>
            <group position-y={-0.4} ref={(o) => { shins.current[i] = o }}>
              <mesh position-y={-0.17}><capsuleGeometry args={[0.046, 0.28, 6, 12]} /><M c={DARK} /></mesh>
              <mesh position-y={-0.36}><cylinderGeometry args={[0.05, 0.065, 0.09, 12]} /><M c="#33241a" /></mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  )
}

function Santa() {
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock }) => { arm.current!.rotation.z = 0.35 + Math.sin(clock.elapsedTime * 7) * 0.4 })
  return (
    <group position={[0.28, 1.12, 0]}>
      <mesh scale={[0.94, 1.02, 0.92]}><sphereGeometry args={[0.46, 32, 24]} /><M c="#c4303c" /></mesh>
      <mesh rotation-x={Math.PI / 2} position-y={-0.1}><torusGeometry args={[0.425, 0.05, 12, 48]} /><M c="#2a2320" /></mesh>
      <mesh position={[0.43, -0.1, 0]}><boxGeometry args={[0.05, 0.14, 0.16]} /><M c="#f2bc45" metal={0.8} r={0.25} /></mesh>
      <mesh position={[0.05, 0.62, 0]}><sphereGeometry args={[0.26, 28, 22]} /><M c="#f3c4a2" /></mesh>
      <mesh position={[0.17, 0.5, 0]} scale={[0.85, 1.1, 1.02]}><sphereGeometry args={[0.235, 24, 20]} /><M c="#ffffff" r={0.85} /></mesh>
      <mesh position={[0.32, 0.62, 0]}><sphereGeometry args={[0.05, 14, 12]} /><M c="#ee9f82" /></mesh>
      {[1, -1].map((s) => <mesh key={s} position={[0.27, 0.7, s * 0.095]}><sphereGeometry args={[0.026, 12, 10]} /><M c="#1f1710" r={0.2} /></mesh>)}
      {[1, -1].map((s) => <mesh key={s} position={[0.33, 0.56, s * 0.075]} scale={[0.7, 0.5, 1.2]}><sphereGeometry args={[0.07, 12, 10]} /><M c="#ffffff" r={0.85} /></mesh>)}
      <mesh position={[0.02, 0.81, 0]} rotation={[Math.PI / 2, 0.12, 0]}><torusGeometry args={[0.225, 0.07, 14, 40]} /><M c="#ffffff" r={0.9} /></mesh>
      <mesh position={[-0.05, 1, 0]} rotation-z={0.28}><coneGeometry args={[0.225, 0.42, 28]} /><M c="#c4303c" /></mesh>
      <mesh position={[-0.21, 1.1, 0]} rotation-z={1.25}><coneGeometry args={[0.13, 0.36, 22]} /><M c="#c4303c" /></mesh>
      <mesh position={[-0.41, 1.12, 0]}><sphereGeometry args={[0.085, 18, 14]} /><M c="#ffffff" r={0.9} /></mesh>
      <group position={[0.05, 0.22, 0.36]} ref={arm}>
        <mesh position-y={0.25}><capsuleGeometry args={[0.1, 0.34, 8, 16]} /><M c="#c4303c" /></mesh>
        <mesh position-y={0.46} rotation-x={Math.PI / 2}><torusGeometry args={[0.085, 0.04, 10, 24]} /><M c="#ffffff" r={0.9} /></mesh>
        <mesh position-y={0.58}><sphereGeometry args={[0.095, 18, 14]} /><M c="#2f7d5b" /></mesh>
      </group>
      <group position={[0.22, 0.12, -0.34]} rotation-z={-1.35}>
        <mesh position-y={0.2}><capsuleGeometry args={[0.1, 0.3, 8, 16]} /><M c="#c4303c" /></mesh>
        <mesh position-y={0.44}><sphereGeometry args={[0.095, 18, 14]} /><M c="#2f7d5b" /></mesh>
      </group>
    </group>
  )
}

const DEER = [2.6, 4.25, 5.9]

/** Santa, sleigh and three pairs of reindeer. One unit is about the height of a seat; the team faces +x. */
export function Sleigh() {
  const cart = useRef<THREE.Group>(null)
  const parts = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.15, 1.62).bezierCurveTo(-1.42, 1.7, -1.5, 1.42, -1.28, 1.34)
    s.bezierCurveTo(-1.12, 1.0, -1.16, 0.5, -0.78, 0.36).lineTo(0.75, 0.36)
    s.bezierCurveTo(1.2, 0.4, 1.36, 0.78, 1.24, 1.2).bezierCurveTo(1.2, 1.42, 0.98, 1.42, 0.98, 1.22)
    s.bezierCurveTo(1.0, 0.92, 0.8, 0.82, 0.5, 0.84).lineTo(-0.36, 0.84).bezierCurveTo(-0.72, 0.9, -0.86, 1.2, -1.15, 1.62)
    const hull = extrude(s, 1.0, 0.06)
    const runner = tube([[-1.35, 0.1, 0], [-0.6, 0.02, 0], [0.6, 0.02, 0], [1.25, 0.1, 0], [1.6, 0.42, 0], [1.5, 0.74, 0], [1.28, 0.66, 0]], 0.045, 90)
    const trim = tube([[-1.26, 1.42, 0], [-1.1, 0.98, 0], [-0.92, 0.55, 0], [-0.6, 0.45, 0], [0.7, 0.45, 0], [1.08, 0.62, 0], [1.2, 1.0, 0]], 0.028, 80)
    const rein = tube([[0.95, 1.12, 0], [2.0, 1.02, 0], [3.0, 1.1, 0], [4.6, 1.1, 0], [6.3, 1.16, 0]], 0.018, 60)
    return { hull, runner, trim, rein }
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 3.1
    cart.current!.position.y = Math.sin(t) * 0.07
    cart.current!.rotation.z = Math.cos(t) * 0.025
  })
  return (
    <group position={[-2.6, -0.95, 0]}>
      <group ref={cart}>
        <mesh geometry={parts.hull}><M c="#b92935" r={0.38} /></mesh>
        {[0.52, -0.52].map((z) => <mesh key={z} geometry={parts.trim} position-z={z}><M c="#f2bc45" metal={0.7} r={0.28} glow={0.08} /></mesh>)}
        {[0.42, -0.42].map((z) => <mesh key={z} geometry={parts.runner} position-z={z}><M c="#f2bc45" metal={0.7} r={0.28} glow={0.08} /></mesh>)}
        {[-0.65, 0.6].flatMap((x) => [0.42, -0.42].map((z) => <mesh key={`${x}${z}`} position={[x, 0.2, z]}><cylinderGeometry args={[0.03, 0.03, 0.36, 10]} /><M c="#f2bc45" metal={0.7} r={0.3} /></mesh>))}
        <mesh position={[-0.52, 1.3, 0]} scale={[0.95, 1.1, 0.95]}><sphereGeometry args={[0.46, 28, 20]} /><M c="#8c5f3a" r={0.9} /></mesh>
        <mesh position={[-0.5, 1.8, 0]} rotation-z={0.1}><coneGeometry args={[0.2, 0.3, 20]} /><M c="#8c5f3a" r={0.9} /></mesh>
        <mesh position={[-0.68, 1.86, 0.2]} rotation={[0.3, 0.5, 0.35]}><boxGeometry args={[0.3, 0.3, 0.3]} /><M c="#2f7d5b" /></mesh>
        <mesh position={[-0.34, 1.9, -0.12]} rotation={[0.2, 0.3, -0.3]}><boxGeometry args={[0.26, 0.34, 0.26]} /><M c="#f2bc45" /></mesh>
        <Santa />
      </group>
      <mesh geometry={parts.rein} position-z={0.42}><M c="#5d2a22" /></mesh>
      <mesh geometry={parts.rein} position-z={-0.42}><M c="#5d2a22" /></mesh>
      {DEER.flatMap((x, i) => [0.42, -0.42].map((z, j) => <Reindeer key={`${i}${j}`} position={[x + j * 0.22, 0.05, z]} phase={i * 1.1 + j * 0.7} lead={i === 2 && j === 0} />))}
    </group>
  )
}
