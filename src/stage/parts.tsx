import { useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { sweep, type Path, type Section } from './geometry'
import { Satin, Still, tone, useLook, useQuality, useTone } from './materials'

/** Any generated geometry, disposed with its component. */
export function Shape({ make, deps = [], children, ...rest }: { make: () => THREE.BufferGeometry; deps?: unknown[]; children: ReactNode } & Omit<ThreeElements['mesh'], 'children'>) {
  // The caller lists what the geometry depends on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, deps)
  useEffect(() => () => g.dispose(), [g])
  return <mesh castShadow receiveShadow geometry={g} {...rest}>{children}</mesh>
}

interface RibbonProps {
  path: Path
  section: Section
  colors: string[]
  up?: [number, number, number]
  segments?: number
  flow?: number
  repeat?: number
  glow?: number
}

export function Ribbon({ path, section, colors, up, segments = 200, flow, repeat, glow }: RibbonProps) {
  const quality = useQuality()
  const { festive } = useLook()
  const g = useMemo(() => {
    const stops = colors.map((c) => new THREE.Color(tone(c, festive)))
    return sweep(path, section, quality === 'full' ? segments : Math.round(segments * 0.6), up, (t, c) => {
      const k = Math.min(0.9999, t) * (stops.length - 1)
      const i = Math.floor(k)
      c.copy(stops[i]).lerp(stops[Math.min(stops.length - 1, i + 1)], k - i)
    })
    // Paths are module constants or memoised by the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, quality, festive])
  useEffect(() => () => g.dispose(), [g])
  return (
    <mesh geometry={g} castShadow receiveShadow>
      <Satin vertexColors flow={flow} repeat={repeat} glow={glow} />
    </mesh>
  )
}

/** A round pipe. Corners are filleted, so right angles stay crisp without kinks. */
export function Pipe({ points, r = 0.05, bend = 0.18, color = '#a99bff', flow = 0.1, repeat = 2, glow = 0.45 }: {
  points: [number, number, number][]; r?: number; bend?: number; color?: string; flow?: number; repeat?: number; glow?: number
}) {
  const path = useMemo(() => pipePath(points, bend), []) // eslint-disable-line react-hooks/exhaustive-deps
  const g = useMemo(() => new THREE.TubeGeometry(path, 180, r, 14), [path, r])
  useEffect(() => () => g.dispose(), [g])
  return <mesh geometry={g} castShadow receiveShadow><Satin color={color} flow={flow} repeat={repeat} glow={glow} /></mesh>
}

export function pipePath(points: [number, number, number][], bend = 0.18) {
  const v = points.map((p) => new THREE.Vector3(...p))
  const path = new THREE.CurvePath<THREE.Vector3>()
  let from = v[0]
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(bend))
    const b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(bend))
    path.add(new THREE.LineCurve3(from, a))
    path.add(new THREE.QuadraticBezierCurve3(a, v[i], b))
    from = b
  }
  path.add(new THREE.LineCurve3(from, v[v.length - 1]))
  return path
}

export const along = (c: THREE.Curve<THREE.Vector3>): Path => (t, out) => c.getPointAt(Math.min(1, Math.max(0, t)), out)

/** Small beads that ride along one or more paths. */
export function Beads({ paths, count, speed = 0.05, size = 0.035, color = '#ffffff', lift = 0.09, spread = 0.12 }: {
  paths: Path[]; count: number; speed?: number; size?: number; color?: string; lift?: number; spread?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const still = useContext(Still)
  const paint = useTone()(color)
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({
    t: (i * 0.618) % 1, p: i % paths.length, v: 0.7 + ((i * 0.37) % 1) * 0.6, s: 0.55 + ((i * 0.71) % 1) * 0.75, o: ((i * 0.83) % 1) - 0.5,
  })), [count, paths.length])
  const time = useRef(0)
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3() }), [])
  useFrame((_, dt) => {
    if (!still) time.current += Math.min(dt, 0.05)
    seeds.forEach((b, i) => {
      const t = (b.t + time.current * speed * b.v) % 1
      paths[b.p](t, tmp.v)
      tmp.v.y += lift
      tmp.v.z += b.o * spread
      const fade = Math.min(1, t * 12, (1 - t) * 12)
      tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(size * b.s * fade))
      ref.current?.setMatrixAt(i, tmp.m)
    })
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false} castShadow>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color={paint} roughness={0.22} emissive={paint} emissiveIntensity={0.2} />
    </instancedMesh>
  )
}

/** Printed lettering, drawn once to a texture in the site typeface. */
export function Label({ text, size = 0.3, color: base = '#475569', weight = 600, align = 'center', floor = false, ...rest }: {
  text: string; floor?: boolean; size?: number; color?: string; weight?: number; align?: 'center' | 'left'
} & Omit<ThreeElements['mesh'], 'children'>) {
  const { dark, festive } = useLook()
  // Lettering printed on the ground has to follow the ground.
  const color = floor && dark ? (base === '#475569' ? '#b6c3d6' : '#8fbaff') : tone(base, festive && base === '#2563eb')
  const { map, w } = useMemo(() => {
    const px = 96
    const c = document.createElement('canvas')
    const x = c.getContext('2d')!
    const font = `${weight} ${px}px "Manrope Variable", sans-serif`
    x.font = font
    const width = Math.ceil(x.measureText(text).width) + 16
    c.width = width
    c.height = px * 1.4
    x.font = font
    x.fillStyle = color
    x.textBaseline = 'middle'
    x.fillText(text, 8, c.height / 2)
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    return { map, w: width / px }
  }, [text, color, weight])
  const plane = useMemo(() => {
    const g = new THREE.PlaneGeometry(w * size, 1.4 * size)
    if (align === 'left') g.translate((w * size) / 2, 0, 0)
    return g
  }, [w, size, align])
  useEffect(() => () => { map.dispose(); plane.dispose() }, [map, plane])
  return (
    <mesh {...rest} geometry={plane}>
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  )
}

/** Eases a group toward a target every frame, without re-rendering React. */
export function Ease({ y = 0, x = 0, z = 0, scale = 1, rate = 5, children }: { y?: number; x?: number; z?: number; scale?: number; rate?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const still = useContext(Still)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * rate)
    g.position.x += (x - g.position.x) * k
    g.position.y += (y - g.position.y) * k
    g.position.z += (z - g.position.z) * k
    g.scale.setScalar(g.scale.x + (scale - g.scale.x) * k)
  })
  return <group ref={ref} position={[x, y, z]} scale={scale}>{children}</group>
}

/** Runs every frame with a smoothed scroll position. With reduced motion it reads as centred. */
export function useScrolled(progress: { current: number }, apply: (p: number, time: number) => void, rest = 0) {
  const still = useContext(Still)
  const p = useRef<number | null>(null)
  useFrame((s, dt) => {
    const goal = still ? rest : progress.current
    p.current = p.current === null || still ? goal : p.current + (goal - p.current) * (1 - Math.exp(-Math.min(dt, 0.05) * 6))
    apply(p.current, still ? 0 : s.clock.elapsedTime)
  })
}

export const ease = (p: number, from: number, to: number) => THREE.MathUtils.smootherstep(p, from, to)

/** Rises out of the floor as its section scrolls in. */
export function Grow({ progress, delay = 0, children, ...rest }: { progress: { current: number }; delay?: number; children: ReactNode } & Omit<ThreeElements['group'], 'children'>) {
  const ref = useRef<THREE.Group>(null)
  useScrolled(progress, (p) => {
    const k = ease(p, -0.8 + delay, -0.38 + delay)
    ref.current!.scale.set(1, Math.max(0.001, k), 1)
  })
  return <group {...rest}><group ref={ref}>{children}</group></group>
}
