import { useEffect, useRef, useState } from 'react'
import { advance, Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { LookContext, Quality, Still, type Look } from './materials'
import { giveUp3D } from '../hooks/use3D'
import { visibleScenes } from '../hooks/useTheme'
import { motion } from './Studio'
import { groundOf, type SceneName, type SceneProps } from './types'
import { scenes } from './scenes'

let listening = false
function listen() {
  if (listening) return
  listening = true
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    motion.x = (e.clientX / window.innerWidth) * 2 - 1
    motion.y = (e.clientY / window.innerHeight) * 2 - 1
  }, { passive: true })
}

/** With reduced motion nothing loops, so redraw only when a choice changes. */
function Redraw({ on }: { on: unknown }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    invalidate()
    const ids = [120, 500].map((ms) => setTimeout(invalidate, ms))
    return () => ids.forEach(clearTimeout)
  }, [on, invalidate])
  return null
}

/** Compiles shaders off the main path, then reports the first finished frame. */
function Start({ running, still, slow, onWarm, onReady }: { running: boolean; still: boolean; slow: boolean; onWarm: () => void; onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  const get = useThree((s) => s.get)
  const frames = useRef(0)
  useEffect(() => {
    let alive = true
    gl.compileAsync(scene, camera).catch(() => {}).then(() => { if (alive) onWarm() })
    return () => { alive = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!running) return
    const draw = () => advance(performance.now(), true, get())
    visibleScenes.add(draw)
    return () => { visibleScenes.delete(draw) }
  }, [running, get])
  useEffect(() => {
    // Shadows are the dearest part of a frame. Every second one is plenty.
    gl.shadowMap.autoUpdate = still
    gl.shadowMap.needsUpdate = true
  }, [gl, still])
  const pace = useRef<number[]>([])
  useFrame((_, dt) => {
    frames.current++
    // Under four frames a second, over and over, is worse than a still picture.
    if (!still && frames.current > 6 && document.visibilityState === 'visible') {
      pace.current.push(dt)
      if (pace.current.length === 12) {
        if (pace.current.filter((d) => d > 0.25).length > 9) giveUp3D()
        pace.current = []
      }
    }
    if (!still && frames.current % (slow ? 5 : 2) === 1) gl.shadowMap.needsUpdate = true
    if (frames.current === 2) onReady()
  })
  return null
}

export default function StageCanvas({ name, running, still, light, onReady, onLost, look, ...scene }: SceneProps & {
  look: Look; name: SceneName; running: boolean; still: boolean; light: boolean; onReady: () => void; onLost: (e: Event) => void
}) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, light ? 1.5 : 1.6))
  const [slow, setSlow] = useState(false)
  const [warm, setWarm] = useState(false)
  const Scene = scenes[name]
  // The scenes that travel the most do without refraction, which costs a second render of every frame.
  const plain = light || name === 'story' || name === 'tower' || name === 'rocket' || name === 'data' || name === 'flagship' || name === 'car'
  useEffect(listen, [])
  const ground = groundOf(name, look.dark)
  return (
    <Canvas
      shadows={{ type: THREE.VSMShadowMap }} dpr={dpr} frameloop={!warm ? 'never' : still ? 'demand' : running ? 'always' : 'never'}
      camera={{ fov: 24, near: 1, far: 90 }} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping
        gl.toneMappingExposure = 1.02
        gl.transmissionResolutionScale = 0.5
        gl.domElement.addEventListener('webglcontextlost', onLost)
      }}
    >
      <color attach="background" args={[ground]} />
      <PerformanceMonitor onDecline={() => { setSlow(true); setDpr((d) => Math.max(0.75, d - 0.35)) }} />
      <Quality.Provider value={plain ? 'light' : 'full'}>
        <LookContext.Provider value={look}>
        <Still.Provider value={still}>
          <Scene {...scene} />
          <Start running={running} still={still} slow={slow} onWarm={() => setWarm(true)} onReady={onReady} />
          {still && <Redraw on={`${warm}${scene.active}${look.dark}${look.festive}`} />}
        </Still.Provider>
        </LookContext.Provider>
      </Quality.Provider>
    </Canvas>
  )
}
