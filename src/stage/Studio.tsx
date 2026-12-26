import { useContext, useMemo, useRef } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Still, useLook, useQuality } from './materials'

/** White-room lighting shared by every scene: a large softbox, two cards and a soft floor shadow. */
export function Studio({ floor = 0, reach = 9, shadow = 0.16, follow }: { floor?: number | null; reach?: number; shadow?: number; follow?: () => [number, number] }) {
  const sun = useRef<THREE.DirectionalLight>(null)
  // In a long scene the light travels along, so a small, sharp shadow map is enough.
  useFrame(() => {
    if (!follow || !sun.current) return
    const [x, y] = follow()
    sun.current.position.set(x - 4.5, y + 10, 6)
    sun.current.target.position.set(x, y, 0)
    sun.current.target.updateMatrixWorld()
  })
  const full = useQuality() === 'full'
  const { dark, festive } = useLook()
  const k = dark ? 0.5 : 1
  return (
    <>
      <Environment key={dark ? 'night' : 'day'} resolution={full ? 256 : 128} frames={1}>
        <color attach="background" args={[dark ? '#2c4068' : '#c3d2e6']} />
        <Lightformer form="rect" intensity={3.2 * k} color="#ffffff" position={[0, 9, 1]} scale={[16, 9, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={2.4 * k} color="#ffffff" position={[-9, 3, 5]} scale={[4, 9, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.6 * k} color="#e9f3ff" position={[9, 2.5, 3]} scale={[2.4, 8, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={1.1 * k} color="#ffffff" position={[0, 1, 10]} scale={[14, 3, 1]} rotation-y={Math.PI} />
        <Lightformer form="rect" intensity={0.9 * k} color="#ffffff" position={[0, -5, 0]} scale={[20, 20, 1]} rotation-x={-Math.PI / 2} />
      </Environment>
      <directionalLight
        ref={sun} castShadow position={[-4.5, 10, 6]} intensity={dark ? 1.6 : 1.9} color={dark ? (festive ? '#f2efff' : '#c9dcff') : '#ffffff'} shadow-mapSize={[1024, 1024]}
        shadow-radius={5} shadow-blurSamples={9} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-near={0.5} shadow-camera-far={32}
      />
      {floor !== null && (
        <mesh rotation-x={-Math.PI / 2} position-y={floor - 0.002} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <shadowMaterial key={dark ? 'night' : 'day'} color={dark ? '#03060c' : '#4f6f9c'} opacity={dark ? 0.42 : shadow} />
        </mesh>
      )}
    </>
  )
}

export interface View {
  target: [number, number, number]
  /** Size of the area that must stay in frame, in scene units. */
  box: [number, number]
  /** Viewing angle in degrees: around, and above the horizon. */
  yaw: number
  pitch: number
}

export const motion = { x: 0, y: 0 }

/** Frames a view like a product shot, then lets pointer and scroll nudge it. */
export function ProductCamera({ view: fixed, follow, progress, sway = 1 }: { view: View; follow?: () => View; progress: { current: number }; sway?: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  let view = fixed
  const size = useThree((s) => s.size)
  const still = useContext(Still)
  const now = useMemo(() => ({ t: new THREE.Vector3(...view.target), d: 0, yaw: view.yaw, pitch: view.pitch, px: 0, py: 0, ready: false }), []) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, delta) => {
    if (follow) view = follow()
    const dt = Math.min(delta, 0.05)
    const k = still || !now.ready ? 1 : follow ? 1 : 1 - Math.exp(-dt * 2.6)
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const dist = Math.max(view.box[1] / 2 / tan, view.box[0] / 2 / (tan * (size.width / size.height)))
    now.t.x += (view.target[0] - now.t.x) * k
    now.t.y += (view.target[1] - now.t.y) * k
    now.t.z += (view.target[2] - now.t.z) * k
    now.d += (dist - now.d) * k
    now.yaw += (view.yaw - now.yaw) * k
    now.pitch += (view.pitch - now.pitch) * k
    now.ready = true
    if (!still) {
      now.px += (motion.x - now.px) * (1 - Math.exp(-dt * 3))
      now.py += (motion.y - now.py) * (1 - Math.exp(-dt * 3))
    }
    const scroll = still ? 0 : progress.current
    const yaw = THREE.MathUtils.degToRad(now.yaw + (now.px * 4 + scroll * 9) * sway)
    const pitch = THREE.MathUtils.degToRad(now.pitch + (now.py * 2.2 + scroll * 4) * sway)
    camera.position.set(
      now.t.x + Math.sin(yaw) * Math.cos(pitch) * now.d,
      now.t.y + Math.sin(pitch) * now.d,
      now.t.z + Math.cos(yaw) * Math.cos(pitch) * now.d,
    )
    camera.lookAt(now.t)
  })
  return null
}
