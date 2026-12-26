import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { FLIGHT_MS, OVERSHOOT, type Flight } from '../hooks/useTheme'
import { Sleigh } from './Sleigh'

function dot() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  f.addColorStop(0, 'rgba(255,255,255,1)')
  f.addColorStop(0.35, 'rgba(255,255,255,.85)')
  f.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = f
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

/** Snow and gold dust thrown off along the line where one season meets the other. */
function Trail({ at, vertical, dark }: { at: { current: { x: number; y: number; on: boolean } }; vertical: boolean; dark: boolean }) {
  const size = useThree((s) => s.size)
  const N = vertical ? 260 : 460
  const sets = useMemo(() => {
    const map = dot()
    return (['#ffffff', '#f6bf45'] as const).map((color, k) => {
      const n = k ? Math.round(N * 0.4) : N
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3))
      const m = new THREE.PointsMaterial({ map, color: k || dark ? color : '#a9c8ee', size: k ? 9 : 12, sizeAttenuation: false, transparent: true, depthWrite: false })
      return { g, m, n, gold: !!k, v: Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0 })) }
    })
  }, [N, dark])
  useEffect(() => () => sets.forEach((s) => { s.g.dispose(); s.m.dispose() }), [sets])
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    for (const s of sets) {
      const pos = s.g.attributes.position as THREE.BufferAttribute
      s.v.forEach((q, i) => {
        q.life -= dt * (s.gold ? 0.9 : 0.62)
        if (q.life <= 0 && at.current.on && Math.random() < 0.34) {
          q.life = 0.4 + Math.random() * 0.6
          const near = s.gold
          if (vertical) {
            q.x = near ? at.current.x + (Math.random() - 0.5) * 70 : (Math.random() - 0.5) * size.width * 1.1
            q.y = at.current.y + (near ? 60 : 0) + (Math.random() - 0.5) * 60 - (q.x / size.width) * size.height * 0.1
          } else {
            q.y = near ? at.current.y - 30 + (Math.random() - 0.5) * 80 : (Math.random() - 0.5) * size.height * 1.1
            q.x = at.current.x - (near ? 90 : 0) + (Math.random() - 0.5) * 80 + (q.y / size.height) * size.width * 0.14
          }
          q.vx = (Math.random() - 0.5) * 70 + (vertical ? 0 : 120)
          q.vy = (Math.random() - 0.3) * 60 - (vertical ? 60 : 0)
        }
        if (q.life > 0) {
          q.vy -= 80 * dt
          q.vx *= 1 - dt
          q.x += q.vx * dt
          q.y += q.vy * dt
          pos.setXYZ(i, q.x, q.y, -40)
        } else pos.setXYZ(i, -9999, 0, 0)
      })
      pos.needsUpdate = true
    }
  })
  return <>{sets.map((s, i) => <points key={i} geometry={s.g} material={s.m} frustumCulled={false} />)}</>
}

function Path({ flight, at }: { flight: Flight; at: { current: { x: number; y: number; on: boolean } } }) {
  const ref = useRef<THREE.Group>(null)
  const size = useThree((s) => s.size)
  const begun = useRef(0)
  const frames = useRef(0)
  useEffect(() => { void flight.start.then((t) => { begun.current ||= t }) }, [flight])
  useFrame(() => {
    if (++frames.current === 2) flight.ready()
    const g = ref.current!
    const t = begun.current ? (performance.now() - begun.current) / FLIGHT_MS : 0
    if (t >= 1) { at.current.on = false; flight.done(); return }
    const p = -OVERSHOOT + t * (1 + OVERSHOOT * 2)
    const W = size.width
    const H = size.height
    if (flight.vertical) {
      const sway = Math.sin(p * Math.PI * 1.5 + 0.5)
      const x = sway * W * 0.13
      g.position.set(x, H / 2 - p * H, 0)
      // Nose down, leaning into each turn.
      g.rotation.set(0.1, -0.3, -0.98 + Math.cos(p * Math.PI * 1.5 + 0.5) * 0.26)
      g.scale.setScalar(Math.min(W / 5.4, H / 10))
    } else {
      g.position.set(-W / 2 + p * W, H * (0.05 + Math.sin(p * Math.PI) * 0.09) + Math.sin(p * 9) * H * 0.018, 0)
      g.rotation.set(0.16, -0.34, Math.cos(p * Math.PI) * 0.1)
      g.scale.setScalar(Math.max(58, Math.min(W / 13, H / 7)))
    }
    at.current = { x: g.position.x, y: g.position.y, on: begun.current > 0 && p > -0.05 && p < 1.05 }
  })
  return <group ref={ref} position={[-9999, 0, 0]}><Sleigh /></group>
}

/** A clear sheet over the page that lasts as long as the flight. It never takes clicks. */
export default function SantaFlight({ flight, dark }: { flight: Flight; dark: boolean }) {
  const at = useRef({ x: 0, y: 0, on: false })
  return (
    <div className="santa" aria-hidden="true">
      <Canvas orthographic camera={{ zoom: 1, position: [0, 0, 1200], near: 1, far: 3000 }} dpr={Math.min(devicePixelRatio, 1.6)} gl={{ alpha: true, antialias: true }}>
        <hemisphereLight args={['#ffffff', dark ? '#6f86b0' : '#b9c8e0', dark ? 1.7 : 2.2]} />
        <directionalLight position={[-300, 600, 800]} intensity={2.4} />
        <Path flight={flight} at={at} />
        <Trail at={at} vertical={flight.vertical} dark={dark} />
      </Canvas>
    </div>
  )
}
