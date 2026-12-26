import { useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { PANEL, liftAt, lockedAt, parts, playing, rocket } from '../../data/launch'
import { extrude } from '../geometry'
import { Hat } from '../festive'
import { Metal, palette, Porcelain, Still, tone, useLook, useQuality, useTone } from '../materials'
import { ease, Shape } from '../parts'
import { ProductCamera, Studio, type View } from '../Studio'
import type { SceneProps } from '../types'

const R = 1.02
const hash = (n: number) => { const s = Math.sin(n * 78.2 + 4.7) * 43758.5; return s - Math.floor(s) }
const smooth = THREE.MathUtils.smoothstep

const Paint = ({ c }: { c: string }) => <meshPhysicalMaterial color={useTone()(c)} roughness={0.35} clearcoat={0.6} side={THREE.DoubleSide} />
const Lathe = ({ pts, children }: { pts: [number, number][]; children: ReactNode }) => (
  <Shape make={() => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 72)}>{children}</Shape>
)
const Ring = ({ y, r = R }: { y: number; r?: number }) => <mesh position-y={y} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[r, 0.045, 14, 72]} /><Metal /></mesh>
const Can = ({ h, c }: { h: number; c: string }) => <Lathe pts={[[0, -h / 2], [R - 0.08, -h / 2], [R, -h / 2 + 0.08], [R, h / 2 - 0.08], [R - 0.08, h / 2], [0, h / 2]]}><Paint c={c} /></Lathe>

function fin() {
  const s = new THREE.Shape()
  s.moveTo(0, 0.4).bezierCurveTo(0.35, 0.3, 0.75, -0.2, 0.8, -0.95).lineTo(0, -0.42).lineTo(0, 0.4)
  return extrude(s, 0.1, 0.025, 20)
}

/** Records tumbling inside the glass stage. */
function Records() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const { festive } = useLook()
  const still = useContext(Still)
  const o = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < 44; i++) ref.current!.setColorAt(i, c.set(tone([palette.blue, palette.cyan, palette.lavender][i % 3], festive)))
    ref.current!.instanceColor!.needsUpdate = true
  }, [festive])
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime * (0.35 + liftAt(rocket.shown) * 3)
    for (let i = 0; i < 44; i++) {
      const a = i * 2.4 + t * (0.6 + hash(i) * 0.8)
      const r = 0.18 + hash(i + 9) * 0.6
      o.position.set(Math.cos(a) * r, -0.38 + ((hash(i + 3) + t * 0.12) % 1) * 0.76, Math.sin(a) * r)
      o.rotation.set(i + t, i * 2 + t, 0)
      o.scale.set(0.2, 0.08, 0.14)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[undefined, undefined, 44]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.35} /></instancedMesh>
}

const BODIES: ReactNode[] = [
  <>
    <Can h={0.95} c="#f6f9fd" /><Ring y={0.48} />
    {[0, 1, 2, 3].map((k) => <group key={k} rotation-y={k * (Math.PI / 2) + 0.5}><Shape make={fin} position={[R - 0.03, 0, 0]}><Paint c="#2f74f0" /></Shape></group>)}
    <Lathe pts={[[0.34, -0.45], [0.42, -0.62], [0.72, -1.08], [0.66, -1.08], [0.3, -0.6]]}><Metal color="#c9d2df" /></Lathe>
  </>,
  <><Lathe pts={[[0, -0.62], [0.6, -0.55], [0.92, -0.32], [0.95, 0.32], [0.6, 0.55], [0, 0.62]]}><Paint c="#8bd6ee" /></Lathe><Ring y={0.3} r={0.97} /><Ring y={-0.3} r={0.97} /></>,
  <>
    {[0.38, 0.13, -0.13, -0.38].map((y, k) => <mesh key={y} position-y={y} castShadow receiveShadow><cylinderGeometry args={[R - 0.04, R - 0.04, 0.15, 72]} /><Paint c={k % 2 ? '#dbe8fb' : '#ffffff'} /></mesh>)}
    <mesh castShadow><cylinderGeometry args={[0.5, 0.5, 1, 40]} /><Metal /></mesh>
    {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} position={[Math.cos(k * 1.047) * 0.88, 0, Math.sin(k * 1.047) * 0.88]}><cylinderGeometry args={[0.045, 0.045, 1.02, 12]} /><Paint c="#a99bff" /></mesh>)}
  </>,
  <><Can h={1.05} c="#3b82f6" />{[0.22, 0, -0.22].map((y) => <mesh key={y} position-y={y}><cylinderGeometry args={[R + 0.012, R + 0.012, 0.06, 72, 1, true]} /><Paint c="#ffffff" /></mesh>)}</>,
  <>
    <mesh><cylinderGeometry args={[R, R, 1, 72, 1, true]} /><meshPhysicalMaterial color="#bfe0f7" transparent opacity={0.3} roughness={0.05} clearcoat={1} envMapIntensity={1.6} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <Records /><Ring y={0.52} /><Ring y={-0.52} />
  </>,
  <>
    <Can h={1.25} c="#f6f9fd" /><Ring y={0.62} /><Ring y={-0.62} />
    {Array.from({ length: 7 }, (_, k) => (
      <group key={k} rotation-y={(k / 7) * Math.PI * 2}>
        <mesh position={[0, 0.05, R]}><torusGeometry args={[0.2, 0.05, 14, 40]} /><Metal /></mesh>
        <mesh position={[0, 0.05, R + 0.01]}><circleGeometry args={[0.19, 32]} /><Paint c="#7fd0ee" /></mesh>
      </group>
    ))}
  </>,
  <>
    <Lathe pts={[[0, 1.35], [0.09, 1.3], [0.32, 0.85], [0.66, 0.2], [0.9, -0.38], [R, -0.8], [0, -0.8]]}><Paint c="#f6f9fd" /></Lathe>
    <Lathe pts={[[0, 1.38], [0.1, 1.31], [0.335, 0.85], [0.2, 0.85]]}><Paint c="#2f74f0" /></Lathe><Ring y={-0.8} />
  </>,
]

/** One stage. It drops onto the rocket when its turn comes, and swells a little when it is pointed at or related to the chosen skill. */
function Part({ i, onSelect }: { i: number; onSelect?: (i: number) => void }) {
  const ref = useRef<THREE.Group>(null)
  const [over, setOver] = useState(false)
  const still = useContext(Still)
  useFrame((_, dt) => {
    const e = ease(lockedAt(rocket.shown) - (i - 1), 0.05, 0.95)
    const g = ref.current!
    const land = Math.max(0, Math.sin(Math.min(1, Math.max(0, (e - 0.86) / 0.14)) * Math.PI)) * 0.05
    g.position.y = THREE.MathUtils.lerp(parts[i].apart, parts[i].built, i ? e : 0) - land
    const to = over ? 1.09 : rocket.hot.has(i) ? 1.06 : 1
    const s = g.scale.x + (to - g.scale.x) * (still ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 10))
    g.scale.set(s, 1, s)
    g.rotation.y = (1 - e) * (i ? 1.6 : 0) * (i % 2 ? 1 : -1)
  })
  const pick = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 8) onSelect?.(i) }
  return (
    <group ref={ref} onClick={pick} onPointerOver={(e) => { e.stopPropagation(); setOver(e.pointerType === 'mouse') }} onPointerOut={() => setOver(false)}>
      {BODIES[i]}
      {/* A plain hull makes thin or see-through parts easy to hit. */}
      <mesh visible={false}><cylinderGeometry args={[1.15, 1.15, i === 6 ? 2 : 1.15, 12]} /></mesh>
    </group>
  )
}

/** How far the rocket has climbed. It strains against the ground first, then goes quickly. */
const climb = (lift: number) => 27 * Math.max(0, (lift - 0.24) / 0.76) ** 2.1

const SMOKE = 110
const TILES = 70
/** Smoke on the pad, a trail in the air, and an exhaust made of data records. Everything follows from the time and the lift, so it also runs backwards. */
function Exhaust() {
  const puffs = useRef<THREE.InstancedMesh>(null)
  const tiles = useRef<THREE.InstancedMesh>(null)
  const flame = useRef<THREE.Group>(null)
  const { dark, festive } = useLook()
  const full = useQuality() === 'full'
  const still = useContext(Still)
  const o = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < TILES; i++) tiles.current!.setColorAt(i, c.set(tone([palette.blue, palette.cyan, palette.lavender][i % 3], festive)))
    tiles.current!.instanceColor!.needsUpdate = true
  }, [festive])
  useFrame(({ clock }) => {
    const lift = liftAt(rocket.shown)
    const on = lift > 0.004 && !still
    puffs.current!.visible = tiles.current!.visible = flame.current!.visible = on
    if (!on) return
    const t = clock.elapsedTime
    const y = climb(lift)
    const thrust = smooth(lift, 0.02, 0.16)
    const ground = smooth(lift, 0.03, 0.26) * (1 - smooth(lift, 0.62, 0.96))
    const tail = Math.min(11, y * 1.1)
    for (let i = 0; i < SMOKE; i++) {
      const age = (t * (0.28 + hash(i) * 0.16) + hash(i + 50)) % 1
      const a = i * 2.4
      if (i < 74) {
        const far = 0.7 + age * (2.6 + hash(i + 7) * 3.4) * (0.35 + ground * 0.65)
        o.position.set(Math.cos(a) * far, -0.05 + age * (0.3 + hash(i + 11) * 1.1), Math.sin(a) * far * 0.75)
        o.scale.setScalar(Math.max(0.001, Math.sin(age * Math.PI) ** 0.6 * (0.32 + hash(i + 3) * 0.5) * ground))
      } else {
        const spread = 0.16 + age * 0.75
        o.position.set(Math.cos(a) * spread, y - 0.9 - age * tail, Math.sin(a) * spread)
        o.scale.setScalar(Math.max(0.001, (0.16 + age * 0.62) * (1 - age ** 3) * smooth(y, 0.3, 3) * (1 - smooth(lift, 0.86, 1))))
      }
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      puffs.current!.setMatrixAt(i, o.matrix)
    }
    for (let i = 0; i < TILES; i++) {
      const age = (t * (0.8 + hash(i) * 0.7) + hash(i + 21)) % 1
      const a = i * 2.4 + t
      const r = 0.12 + age * (0.5 + hash(i + 5) * 0.9)
      o.position.set(Math.cos(a) * r, Math.max(-0.1, y - 0.35 - age * (1.2 + Math.min(6, y * 1.4))), Math.sin(a) * r)
      o.rotation.set(age * 9 + i, i, age * 6)
      o.scale.set(0.19, 0.07, 0.13).multiplyScalar(Math.max(0.001, thrust * (1 - age ** 4)))
      o.updateMatrix()
      tiles.current!.setMatrixAt(i, o.matrix)
    }
    puffs.current!.instanceMatrix.needsUpdate = tiles.current!.instanceMatrix.needsUpdate = true
    flame.current!.position.y = y - 0.12
    flame.current!.scale.set(thrust * (0.94 + Math.sin(t * 41) * 0.06), thrust * (0.35 + smooth(y, 0.05, 2) * 0.9 + Math.sin(t * 57) * 0.05), thrust)
  })
  return (
    <>
      <instancedMesh ref={puffs} args={[undefined, undefined, SMOKE]} frustumCulled={false}><sphereGeometry args={[1, full ? 18 : 12, full ? 14 : 9]} /><meshStandardMaterial color={dark ? '#8a9ab6' : '#eef3fa'} roughness={0.95} /></instancedMesh>
      <instancedMesh ref={tiles} args={[undefined, undefined, TILES]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.35} /></instancedMesh>
      <group ref={flame}>
        {([['#ffc65c', 0.6, 2.5, 0.55], ['#ff9a3d', 0.46, 1.8, 0.8], ['#fff1cf', 0.26, 1.05, 1]] as const).map(([c, r, h, k]) => (
          <mesh key={c} position-y={-h / 2} rotation-x={Math.PI} renderOrder={3}><coneGeometry args={[r, h, 36]} /><meshBasicMaterial color={c} transparent opacity={k} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
        ))}
      </group>
    </>
  )
}

const CLOUDS: [number, number, number, number][] = [[-5.6, 13.5, -2, 1.1], [5.2, 15.5, -3, 1.3], [-3.6, 18.5, -4, 0.9], [7.6, 19.5, -1, 1], [-7.8, 21, -3, 1.4], [3.8, 22.5, -5, 1]]
/** What the rocket climbs through: clouds by day, and small lights that show best at night. */
function Sky() {
  const { dark } = useLook()
  const ref = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    for (let i = 0; i < 90; i++) {
      o.position.set((hash(i) - 0.5) * 26, 12 + hash(i + 31) * 20, -4 - hash(i + 60) * 4)
      o.scale.setScalar(0.03 + hash(i + 80) * 0.05)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [])
  useFrame(() => { group.current!.visible = liftAt(rocket.shown) > 0.1 })
  return (
    <group ref={group}>
      {CLOUDS.map(([x, y, z, k]) => (
        <group key={y} position={[x, y, z]} scale={k}>
          {[[-0.85, -0.1, 0.52], [-0.2, 0.18, 0.75], [0.55, 0.02, 0.6], [1.1, -0.14, 0.4]].map(([a, b, r]) => <mesh key={a} position={[a, b, 0]}><sphereGeometry args={[r, 28, 20]} /><meshStandardMaterial color={dark ? '#41557a' : '#f3f7fc'} roughness={0.95} /></mesh>)}
        </group>
      ))}
      <instancedMesh ref={ref} args={[undefined, undefined, 90]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={dark ? '#dfe9ff' : '#a9c8f3'} toneMapped={false} /></instancedMesh>
    </group>
  )
}

const mix = THREE.MathUtils.lerp
const heightOf = (i: number, s: number) => mix(parts[i].apart, parts[i].built, i ? ease(s - (i - 1), 0.05, 0.95) : 0)

export function RocketScene({ progress, onSelect }: SceneProps) {
  const still = useContext(Still)
  const { festive } = useLook()
  const size = useThree((s) => s.size)
  const tall = rocket.stacked
  const ship = useRef<THREE.Group>(null)
  const turn = useRef<THREE.Group>(null)
  const pole = useRef<THREE.Mesh>(null)
  const none = useRef(0)
  const calm = useRef(0)
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const auto = still ? null : playing(performance.now())
    if (auto !== null) calm.current = clock.elapsedTime + 2
    const goal = still ? 0 : auto ?? (rocket.pinned ? progress.current : 0)
    // After a button launch the rocket comes back down gently.
    const rate = auto !== null ? 6 : clock.elapsedTime < calm.current ? 2.2 : 9
    rocket.shown = still ? 0 : rocket.shown + (goal - rocket.shown) * (1 - Math.exp(-dt * rate))
    const lift = liftAt(rocket.shown)
    const shake = still ? 0 : smooth(lift, 0.02, 0.2) * (1 - smooth(lift, 0.4, 0.7)) * 0.028
    ship.current!.position.set(Math.sin(clock.elapsedTime * 71) * shake, climb(lift), Math.cos(clock.elapsedTime * 63) * shake)
    // In the air the arrows lean it a little.
    const lean = still ? 0 : -rocket.hold * 0.075 * smooth(lift, 0.25, 0.45)
    ship.current!.rotation.z += (lean - ship.current!.rotation.z) * (1 - Math.exp(-dt * 4))
    if (!still) {
      rocket.push += (rocket.hold * 5 - rocket.push) * (rocket.hold ? 1 - Math.exp(-dt * 6) : 0)
      turn.current!.rotation.y += dt * (0.16 + rocket.push)
      rocket.push *= Math.exp(-dt * 2.2)
    }
    const built = lockedAt(rocket.shown) / 6
    pole.current!.scale.y = mix(1, 0.62, built)
    pole.current!.position.y = 0.6 + 5.2 * pole.current!.scale.y
  }, -1)
  const follow = useMemo(() => (): View => {
    const p = rocket.shown
    const s = lockedAt(p)
    const lift = liftAt(p)
    const up = climb(lift)
    // Closing in waits for the nose, so nothing still hanging above is cut off.
    const built = ease(s, 5.25, 6)
    // Whole rocket in view. The camera chases it, then lets it go.
    const all: View = { target: [0, mix(6, 4.55, built), 0], box: [5, mix(14.4, 11.6, built)], yaw: 0, pitch: 7 }
    if (tall) {
      // On a phone it moves up the rocket one part at a time.
      const i = Math.min(5, Math.floor(s))
      const at = mix(heightOf(i, s), heightOf(i + 1, s), s - i) + 0.45
      const near = smooth(p, 0.015, 0.06) * (1 - smooth(p, 0.58, 0.66))
      // The skills cover the lower part of the canvas until the rocket is ready.
      const cover = (rocket.pinned ? PANEL / size.height : 0) * (1 - smooth(p, 0.58, 0.66))
      const tall1 = mix(all.box[1], 5.4, near) / (1 - cover)
      all.target[1] = mix(all.target[1], at - 0.35, near) - (cover / 2) * tall1
      all.box[1] = tall1
      all.box[0] = mix(4.6, 3.6, near)
      all.pitch = mix(7, 13, near)
    }
    all.target[1] += up * 0.56
    return all
  }, [tall, size.height])
  const lit = useMemo(() => (): [number, number] => [0, follow().target[1] - 1], [follow])
  return (
    <>
      <Studio reach={8} floor={-0.36} follow={lit} />
      <ProductCamera key={tall ? 'tall' : 'wide'} view={follow()} follow={follow} progress={none} sway={0.7} />
      <mesh position-y={-0.29} receiveShadow castShadow><cylinderGeometry args={[2.5, 2.56, 0.14, 100]} /><Porcelain /></mesh>
      <mesh position-y={-0.2} rotation-x={Math.PI / 2}><torusGeometry args={[1.9, 0.03, 12, 100]} /><Metal roughness={0.16} /></mesh>
      <group ref={ship}>
        <mesh ref={pole}><cylinderGeometry args={[0.035, 0.035, 10.4, 12]} /><Metal color="#c5d2e6" /></mesh>
        <group ref={turn}>
          {parts.map((p, i) => <Part key={p.name} i={i} onSelect={onSelect} />)}
          {festive && <NoseHat />}
        </group>
      </group>
      <Exhaust />
      <Sky />
      <Anchors />
    </>
  )
}

function NoseHat() {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => { ref.current!.position.y = heightOf(6, lockedAt(rocket.shown)) + 1.02 })
  return <group ref={ref} scale={0.62}><Hat position={[0, 0, 0]} /></group>
}

/** Tells the page where each part is on screen, so the name lines can reach it. */
function Anchors() {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const s = lockedAt(rocket.shown)
    const up = climb(liftAt(rocket.shown))
    camera.updateMatrixWorld()
    parts.forEach((p, i) => {
      const y = heightOf(i, s) + up + (i === 6 ? -0.3 : i === 0 ? 0.2 : 0)
      v.set(p.side * (R + 0.1), y, 0).project(camera)
      rocket.anchors[i].x = (v.x * 0.5 + 0.5) * size.width
      rocket.anchors[i].y = (-v.y * 0.5 + 0.5) * size.height
    })
    rocket.onFrame?.()
  })
  return null
}
