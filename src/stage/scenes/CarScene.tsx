import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ARRIVE, brakeAt, BUILT, fitted, GO, nitroAt, paceAt, placeAt, playing, race } from '../../data/race'
import { buildCar } from '../car'
import { groundOf } from '../types'
import { Metal, palette, Porcelain, Still, tone, useLook, useQuality } from '../materials'
import { Pine } from '../festive'
import { ProductCamera, Studio, type View } from '../Studio'
import type { SceneProps } from '../types'

const hash = (n: number) => { const s = Math.sin(n * 91.7 + 2.3) * 43758.5; return s - Math.floor(s) }
const smooth = THREE.MathUtils.smoothstep
const mix = THREE.MathUtils.lerp

/** Shared by everything that passes by: how far the world has moved, and how fast. */
const world = { gone: 0, speed: 0 }

const Skin = () => <meshStandardMaterial vertexColors roughness={0.24} />

function Car() {
  const { festive } = useLook()
  const still = useContext(Still)
  const g = useMemo(() => buildCar(festive), [festive])
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g])
  const car = useRef<THREE.Group>(null)
  const chassis = useRef<THREE.Group>(null)
  const part = useRef<Record<string, THREE.Object3D | null>>({})
  const wheels = useRef<(THREE.Group | null)[]>([])
  useFrame(({ clock }) => {
    const p = race.shown
    const t = still ? 0 : clock.elapsedTime
    const pace = paceAt(p)
    const brake = brakeAt(p)
    const squat = nitroAt(p)
    const loose = (k: number) => 1 - fitted(p, k)
    car.current!.position.x = placeAt(p)
    car.current!.position.z = Math.sin(t * 1.7) * 0.22 * pace + race.lane
    car.current!.rotation.y = race.turn + (Math.cos(t * 1.7) * 0.014 + race.steer * 0.09) * pace
    chassis.current!.rotation.x = race.steer * -0.03 * pace
    // It sits back under nitro, dips under braking and trembles while it waits.
    const idle = smooth(p, BUILT - 0.02, BUILT) * (still ? 0 : 1)
    chassis.current!.rotation.z = -0.016 * squat + 0.026 * brake - race.rev * 0.012
    chassis.current!.position.y = Math.sin(t * 58) * 0.011 * idle * (0.5 + race.rev) + Math.sin(t * 37) * 0.018 * pace
    const at = part.current
    at.front!.position.x = mix(0.95, 0, loose(2))
    at.rear!.position.set(mix(-1.55, 0, loose(3)), mix(-0.3, 0, loose(3)), 0)
    at.podL!.position.z = loose(1) * 0.9
    at.podR!.position.z = loose(1) * -0.9
    at.cover!.position.set(0, loose(5) * 2 - 0.26, 0)
    at.cover!.rotation.z = loose(5) * -0.06
    wheels.current.forEach((w, i) => {
      const side = i % 2 ? -1 : 1
      const off = loose(i < 2 ? 0 : 1)
      w!.position.z = side * (2.32 + off * 1.25)
      w!.children[0].rotation.z = world.gone / 1.12 + (i > 1 ? race.rev * t * 14 : 0)
      w!.rotation.y = i < 2 ? (Math.sin(t * 1.7) * 0.05 + race.steer * 0.3) * pace : 0
    })
  })
  const mesh = (key: keyof typeof g) => <mesh geometry={g[key]} castShadow receiveShadow><Skin /></mesh>
  return (
    <group ref={car}>
      <group ref={chassis}>
        {mesh('body')}
        <mesh geometry={g.steel} castShadow><Metal roughness={0.22} /></mesh>
        {(['podL', 'podR', 'cover', 'front', 'rear'] as const).map((k) => <group key={k} ref={(o) => { part.current[k] = o }}>{mesh(k)}</group>)}
        {festive && <Pine position={[2.6, 2.7, 0]} height={1.5} star />}
      </group>
      {[[-5.6, 'narrow'], [-5.6, 'narrow'], [5.4, 'wide'], [5.4, 'wide']].map(([x, k], i) => (
        <group key={i} ref={(o) => { wheels.current[i] = o }} position={[x as number, 1.12, 0]}><group>{mesh(k as 'wide')}</group></group>
      ))}
      <Nitro />
    </group>
  )
}

const PUFFS = 70
const SPARKS = 64
/** Two flames from the exhausts, the smoke behind them, and records thrown out as sparks. */
function Nitro() {
  const still = useContext(Still)
  const full = useQuality() === 'full'
  const { festive, dark } = useLook()
  const flames = useRef<(THREE.Group | null)[]>([])
  const trails = useRef<THREE.Group>(null)
  const smoke = useRef<THREE.InstancedMesh>(null)
  const sparks = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  const shades = festive ? ['#e4483f', '#ffab3d', '#fff0c8'] : ['#2563ff', '#2fc0f2', dark ? '#f2fdff' : '#c9f4ff']
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < SPARKS; i++) sparks.current!.setColorAt(i, c.set(tone([palette.blue, palette.cyan, palette.lavender][i % 3], festive)))
    sparks.current!.instanceColor!.needsUpdate = true
  }, [festive])
  useFrame(({ clock }) => {
    const p = race.shown
    const t = clock.elapsedTime
    const n = still ? 0 : Math.max(nitroAt(p), race.rev * 0.32 * (0.6 + 0.4 * Math.sin(t * 31)))
    const brake = still ? 0 : brakeAt(p)
    const launch = still ? 0 : smooth(p, GO - 0.03, GO + 0.03) * (1 - smooth(p, 0.42, 0.5))
    flames.current.forEach((f, i) => {
      f!.visible = n > 0.02
      const flick = 0.9 + Math.sin(t * (47 + i * 9)) * 0.07 + Math.sin(t * 83) * 0.05
      f!.scale.set(n * flick * (0.5 + nitroAt(p) * 0.75), 0.75 + n * 0.4, 0.75 + n * 0.4)
      ;(f!.children[0] as THREE.Sprite).material.opacity = n * 0.5 * flick
    })
    trails.current!.visible = n > 0.05
    trails.current!.scale.x = Math.max(0.01, nitroAt(p) * (0.6 + world.speed / 90))
    const busy = n > 0.02 || brake > 0.02 || launch > 0.02
    smoke.current!.visible = busy
    sparks.current!.visible = n > 0.02
    if (!busy) return
    for (let i = 0; i < PUFFS; i++) {
      const age = (t * (0.7 + hash(i) * 0.5) + hash(i + 40)) % 1
      const side = i % 2 ? 1 : -1
      if (i < 26) {
        const reach = 3 + n * 9
        o.position.set(9.6 + age * reach, 1.05 + age * age * 1.5, side * 0.5 + (hash(i + 3) - 0.5) * age * 2.2)
        o.scale.setScalar(Math.max(0.001, n * (0.12 + age * 0.62) * (1 - age ** 3)))
      } else {
        // Rubber smoke: at the launch and again under braking.
        const k = Math.max(brake, launch)
        const front = i % 4 < 2 && brake > launch
        o.position.set((front ? -5.6 : 5.4) + 0.8 + age * (brake > launch ? -3.4 + hash(i) * 2 : 4), 0.2 + age * (0.6 + hash(i + 8) * 1.1), side * (2.4 + age * (0.5 + hash(i + 2) * 1.5)))
        o.scale.setScalar(Math.max(0.001, k * Math.sin(age * Math.PI) ** 0.7 * (0.35 + hash(i + 5) * 0.55)))
      }
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      smoke.current!.setMatrixAt(i, o.matrix)
    }
    for (let i = 0; i < SPARKS; i++) {
      const age = (t * (1.1 + hash(i) * 0.9) + hash(i + 70)) % 1
      const a = i * 2.4
      const r = age * (0.5 + hash(i + 4) * 1.3)
      o.position.set(7.6 + age * (5 + n * 9), 1.02 + Math.sin(a) * r * 0.7 + age * 0.3, (i % 2 ? 0.5 : -0.5) + Math.cos(a) * r)
      o.rotation.set(age * 8 + i, i, age * 5)
      o.scale.set(0.24, 0.07, 0.13).multiplyScalar(Math.max(0.001, n * (1 - age ** 3)))
      o.updateMatrix()
      sparks.current!.setMatrixAt(i, o.matrix)
    }
    smoke.current!.instanceMatrix.needsUpdate = sparks.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      {[0.5, -0.5].map((z, i) => (
        <group key={z} ref={(f) => { flames.current[i] = f }} position={[6.85, 1.02, z]}>
          <sprite position={[0.9, 0, 0]} scale={[4.6, 3.2, 1]} renderOrder={3}><Halo color={shades[0]} /></sprite>
          {([[0.52, 6.6, 0.5], [0.36, 4.6, 0.8], [0.2, 2.5, 1]] as const).map(([r, h, k], j) => (
            <mesh key={h} position-x={h / 2} rotation-z={-Math.PI / 2} renderOrder={4 + j}><coneGeometry args={[r, h, 28]} /><meshBasicMaterial color={shades[j]} transparent opacity={k} depthWrite={false} toneMapped={false} /></mesh>
          ))}
        </group>
      ))}
      <group ref={trails} position={[7.2, 0, 0]}>
        {[1.62, -1.62].map((z) => <mesh key={z} position={[9, 1.9, z]}><planeGeometry args={[18, 0.09]} /><Fade color={tone(palette.lavender, festive)} /></mesh>)}
      </group>
      <instancedMesh ref={smoke} args={[undefined, undefined, PUFFS]} frustumCulled={false}><sphereGeometry args={[1, full ? 16 : 11, full ? 12 : 8]} /><meshStandardMaterial color={dark ? '#7f90ad' : '#e9f0fa'} roughness={0.95} /></instancedMesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.35} /></instancedMesh>
    </>
  )
}

/** The light the flames throw on the air around them. */
function Halo({ color }: { color: string }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,.9)')
    g.addColorStop(0.4, 'rgba(255,255,255,.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => map.dispose(), [map])
  return <spriteMaterial map={map} color={color} transparent opacity={0} depthWrite={false} toneMapped={false} />
}

/** A light streak that thins out toward its far end. */
function Fade({ color }: { color: string }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 4
    const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 128, 0)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 128, 4)
    return new THREE.CanvasTexture(c)
  }, [])
  useEffect(() => () => map.dispose(), [map])
  return <meshBasicMaterial map={map} color={color} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
}

const TILE = 12 // track length covered by one repeat of the drawing
const LONG = 264
function Track() {
  const { dark, festive } = useLook()
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 512
    const x = c.getContext('2d')!
    const [road, dash, edge, a, b] = dark ? ['#1c2940', '#4d6388', '#5f789f', '#3f6fd0', '#d7e2f3'] : ['#e3eaf4', '#ffffff', '#ffffff', '#4a86f5', '#cfdcef']
    x.fillStyle = road
    x.fillRect(0, 0, 512, 512)
    // Fine marks along the road, so speed reads even close to the ground.
    for (let i = 0; i < 90; i++) { x.fillStyle = dark ? `rgba(120,150,200,${hash(i) * 0.12})` : `rgba(90,120,170,${hash(i) * 0.1})`; x.fillRect(hash(i + 9) * 460, 46 + hash(i + 5) * 420, 24 + hash(i + 2) * 90, 2) }
    x.fillStyle = dash
    x.fillRect(60, 250, 250, 12)
    x.fillStyle = edge
    x.fillRect(0, 44, 512, 6)
    x.fillRect(0, 462, 512, 6)
    for (let i = 0; i < 8; i++) {
      x.fillStyle = tone(i % 2 ? a : b, festive)
      x.fillRect(i * 64, 0, 64, 36)
      x.fillRect(i * 64, 476, 64, 36)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.repeat.set(LONG / TILE, 1)
    t.anisotropy = 8
    return t
  }, [dark, festive])
  useEffect(() => () => map.dispose(), [map])
  useFrame(() => { map.offset.x = -(world.gone / TILE) % 1 })
  return <mesh rotation-x={-Math.PI / 2} position-y={-0.03} renderOrder={-2}><planeGeometry args={[LONG, 13]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
}

const POSTS = 44
const STREAKS = 46
/** What rushes past: posts beside the track, arches over it, and streaks of data in the air. */
function Roadside() {
  const { festive } = useLook()
  const posts = useRef<THREE.InstancedMesh>(null)
  const streaks = useRef<THREE.InstancedMesh>(null)
  const arches = useRef<(THREE.Group | null)[]>([])
  const o = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    const c = new THREE.Color()
    for (let i = 0; i < POSTS; i++) posts.current!.setColorAt(i, c.set(Math.floor(i / 2) % 2 ? tone(palette.blue, festive) : '#f1f5fb'))
    for (let i = 0; i < STREAKS; i++) streaks.current!.setColorAt(i, c.set(tone([palette.blue, palette.cyan, palette.lavender][i % 3], festive)))
    posts.current!.instanceColor!.needsUpdate = streaks.current!.instanceColor!.needsUpdate = true
  }, [festive])
  const wrap = (v: number, span: number) => ((v % span) + span) % span - span / 2
  useFrame(() => {
    const p = race.shown
    const pace = paceAt(p)
    // The near side stays clear while the car is being shown.
    const show = smooth(p, GO, GO + 0.05) * (1 - smooth(p, 0.72, 0.78))
    for (let i = 0; i < POSTS; i++) {
      const row = Math.floor(i / 2)
      o.position.set(wrap(row * 7 + world.gone, (POSTS / 2) * 7), 0.42 * show, i % 2 ? 8.1 : -8.1)
      o.rotation.set(0, 0, 0)
      o.scale.set(0.34, 0.84, 0.34).multiplyScalar(Math.max(0.001, show))
      o.updateMatrix()
      posts.current!.setMatrixAt(i, o.matrix)
    }
    for (let i = 0; i < STREAKS; i++) {
      const side = i % 2 ? 1 : -1
      o.position.set(wrap(hash(i) * 120 + world.gone * (1.1 + hash(i + 3) * 0.5), 120), 0.5 + hash(i + 7) * 5.4, side * (5.4 + hash(i + 11) * 7))
      o.scale.set(Math.max(0.001, 1 + pace * (3 + hash(i + 1) * 5)), 0.05, 0.05).multiplyScalar(Math.max(0.001, pace))
      o.updateMatrix()
      streaks.current!.setMatrixAt(i, o.matrix)
    }
    posts.current!.instanceMatrix.needsUpdate = streaks.current!.instanceMatrix.needsUpdate = true
    posts.current!.visible = show > 0.01
    streaks.current!.visible = pace > 0.02
    arches.current.forEach((a, i) => {
      a!.position.x = wrap(i * 48 + 24 + world.gone, 144)
      a!.visible = show > 0.3
    })
  })
  return (
    <>
      <instancedMesh ref={posts} args={[undefined, undefined, POSTS]} castShadow frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.5} /></instancedMesh>
      <instancedMesh ref={streaks} args={[undefined, undefined, STREAKS]} frustumCulled={false}><boxGeometry /><meshBasicMaterial toneMapped={false} transparent opacity={0.75} /></instancedMesh>
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => { arches.current[i] = g }} visible={false}>
          <mesh rotation-y={Math.PI / 2} castShadow><torusGeometry args={[7.6, 0.34, 18, 64, Math.PI]} />{i === 1 ? <meshStandardMaterial color={tone(palette.blue, festive)} roughness={0.35} /> : <Porcelain />}</mesh>
        </group>
      ))}
    </>
  )
}

/** The gantry over the start line. Its five lamps come on as the car is finished, and all go out to start the race. */
function Gantry() {
  const { dark } = useLook()
  const ref = useRef<THREE.Group>(null)
  const lamps = useRef<(THREE.MeshStandardMaterial | null)[]>([])
  const start = useRef(0)
  useFrame(() => {
    const p = race.shown
    if (p < GO) start.current = world.gone
    ref.current!.position.x = 11.4 + (world.gone - start.current)
    ref.current!.visible = p < 0.6
    lamps.current.forEach((m, i) => { m!.emissiveIntensity = p < GO && p > 0.2 + i * 0.026 ? 1.5 : 0 })
  })
  return (
    <group ref={ref}>
      {[-6.9, 6.9].map((z) => <mesh key={z} position={[0, 2.9, z]} castShadow><boxGeometry args={[0.42, 5.8, 0.42]} /><Porcelain /></mesh>)}
      <mesh position={[0, 5.9, 0]} castShadow><boxGeometry args={[0.6, 1.1, 14.4]} /><meshStandardMaterial color={dark ? '#2a3a57' : '#26344e'} roughness={0.45} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[-0.36, 5.9, (i - 2) * 1.5]}><sphereGeometry args={[0.36, 24, 16]} /><meshStandardMaterial ref={(m) => { lamps.current[i] = m }} color="#8a2f39" emissive="#ff2d3f" emissiveIntensity={0} roughness={0.3} /></mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[-20.6, 0, 0]}><planeGeometry args={[0.5, 10.8]} /><meshBasicMaterial color={dark ? '#c9d6ea' : '#26344e'} toneMapped={false} /></mesh>
    </group>
  )
}

/** Camera positions along the sequence: at, look at (x, y), frame (w, h), around, above. */
type Shot = [at: number, x: number, y: number, w: number, h: number, yaw: number, pitch: number]
const WIDE: Shot[] = [
  [0, 0, 1.75, 22.5, 10, -26, 19],
  [0.25, 0, 1.75, 22.5, 10, -26, 19],
  [0.34, -1.2, 2.5, 18, 9.4, -56, 9],
  [0.42, -1, 1.4, 16.5, 7.4, -48, 7],
  [0.55, 1.6, 1.5, 19, 8, 40, 11],
  [0.63, 1, 1.6, 23, 9.6, 26, 13],
  [ARRIVE + 0.015, 0, 3.5, 23.5, 13.4, -26, 14],
  [1, 0, 3.7, 23, 13.4, -26, 15],
]
const TALL: Shot[] = [
  [0, 0, 1.6, 16.6, 13, -44, 21],
  [0.25, 0, 1.6, 16.6, 13, -44, 21],
  [0.34, -2, 2.4, 11.5, 11, -62, 9],
  [0.42, -1.4, 1.5, 11, 9, -58, 8],
  [0.55, 2, 1.6, 12.5, 10, 58, 13],
  [0.63, 1.4, 1.8, 14, 11, 48, 15],
  [ARRIVE + 0.015, 0, 5.9, 15.4, 20, -48, 15],
  [1, 0, 5.9, 15.2, 20, -48, 16],
]

export function CarScene({ progress }: SceneProps) {
  const still = useContext(Still)
  const { dark } = useLook()
  const size = useThree((s) => s.size)
  const scene = useThree((s) => s.scene)
  const tall = size.height > size.width * 0.9
  const none = useRef(0)
  const calm = useRef(0)
  useLayoutEffect(() => {
    scene.fog = new THREE.Fog(groundOf('car', dark), 40, 100)
    return () => { scene.fog = null }
  }, [scene, dark])
  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.1)
    const auto = still ? null : playing(performance.now())
    const goal = still || !race.pinned ? (auto ?? 1) : auto ?? progress.current
    if (auto !== null) calm.current = clock.elapsedTime + 1.2
    race.shown = still ? 1 : race.shown + (goal - race.shown) * (1 - Math.exp(-dt * (clock.elapsedTime < calm.current ? 6 : 8)))
    world.speed = still ? 0 : paceAt(race.shown) * (62 + nitroAt(race.shown) * 46)
    world.gone += world.speed * dt
    // On the move the arrows and swipes steer; standing still they turn the car around.
    const pace = paceAt(race.shown)
    if (!race.dragging && !race.steer) race.turn *= Math.exp(-dt * 1.4)
    if (pace < 0.05 && race.steer) race.turn = THREE.MathUtils.clamp(race.turn - race.steer * dt * 1.5, -1.5, 1.5)
    race.lane += (THREE.MathUtils.clamp(race.steer, -1, 1) * 2.7 * Math.min(1, pace * 1.4) - race.lane) * (1 - Math.exp(-dt * 2.8))
    race.rev = still ? 0 : race.rev * Math.exp(-dt * 1.9)
    const f = scene.fog as THREE.Fog | null
    if (f) { const d = camera.position.length(); f.near = d + 10; f.far = d + 62 }
    race.onFrame?.()
  }, -1)
  const follow = useMemo(() => {
    // On short screens the finish sits lower and smaller, clear of the buttons.
    const low = tall && size.height < 560
    const shots = tall ? TALL.map((s, i): Shot => (low && i > 5 ? [s[0], s[1], 7.6, 17.4, 23, s[5], s[6]] : s)) : size.height < 600 ? WIDE.map((s, i): Shot => (i > 5 ? [s[0], s[1], 4.75, 24, 15.2, s[5], s[6]] : s)) : WIDE
    return (): View => {
      const p = race.shown
      let k = 0
      while (k < shots.length - 2 && p > shots[k + 1][0]) k++
      const [a, b] = [shots[k], shots[k + 1]]
      const e = smooth(p, a[0], b[0])
      const v = a.map((x, i) => mix(x, b[i], e))
      // Nitro pulls the view back a little and shakes it.
      const n = still ? 0 : nitroAt(p) * paceAt(p)
      const s = performance.now() / 1000
      return { target: [v[1] + Math.sin(s * 43) * 0.035 * n, v[2] + Math.sin(s * 57) * 0.03 * n, 0], box: [v[3] * (1 + n * 0.07), v[4] * (1 + n * 0.07)], yaw: v[5], pitch: v[6] }
    }
  }, [tall, still, size.height])
  const lit = useMemo(() => (): [number, number] => [THREE.MathUtils.clamp(placeAt(race.shown), -14, 14), 0], [])
  return (
    <>
      <Studio reach={13} floor={0} follow={lit} />
      <ProductCamera key={tall ? 'tall' : 'wide'} view={follow()} follow={follow} progress={none} sway={0.4} />
      <Track />
      <Gantry />
      <Roadside />
      <Car />
    </>
  )
}
