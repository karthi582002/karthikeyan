import { createContext, useContext, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const palette = {
  blue: '#3b82f6', cyan: '#55c7e8', lavender: '#a99bff', sky: '#dceeff', silver: '#e7ecf3', ink: '#182230',
}

/** `full` uses real refraction. `light` swaps it for a tinted, cheaper glass. */
export const Quality = createContext<'full' | 'light'>('full')
export const useQuality = () => useContext(Quality)
export const Still = createContext(false)

/** Which version of the studio is lit: day or night, with or without Christmas. */
export interface Look { dark: boolean; festive: boolean }
export const LookContext = createContext<Look>({ dark: false, festive: false })
export const useLook = () => useContext(LookContext)

const scratch = new THREE.Color()
const hsl = { h: 0, s: 0, l: 0 }
/** At Christmas blue turns red, cyan turns pine and lavender turns gold. Pale icy tints stay. */
export function tone(color: string, festive: boolean) {
  if (!festive) return color
  scratch.set(color).getHSL(hsl, THREE.SRGBColorSpace)
  const h = hsl.h * 360
  if (hsl.s < 0.35 || hsl.l > 0.9 || h < 170 || h > 275) return color
  const [nh, ns, nl] = h > 235 ? [41, 0.78, hsl.l * 0.8] : h < 203 ? [154, 0.48, hsl.l * 0.68] : [354, 0.66, hsl.l * 0.84]
  return `#${scratch.setHSL(nh / 360, ns, nl, THREE.SRGBColorSpace).getHexString()}`
}
export function useTone() {
  const { festive } = useLook()
  return (c: string) => tone(c, festive)
}
/** A plain coloured finish for small parts. */
export const Paint = ({ color, roughness = 0.22, glow = 0 }: { color: string; roughness?: number; glow?: number }) => {
  const c = useTone()(color)
  return <meshStandardMaterial color={c} roughness={roughness} emissive={c} emissiveIntensity={glow} />
}

export function Porcelain({ color = '#f4f7fb' }: { color?: string }) {
  return <meshPhysicalMaterial color={useTone()(color)} roughness={0.42} clearcoat={0.55} clearcoatRoughness={0.3} />
}

export const Metal = ({ color = '#dfe5ee', roughness = 0.2 }: { color?: string; roughness?: number }) => (
  <meshStandardMaterial color={color} metalness={1} roughness={roughness} />
)

export function Glass({ tint = '#a9d8f7', thickness = 0.35, density = 1.6, attach }: { tint?: string; thickness?: number; density?: number; attach?: string }) {
  const { dark } = useLook()
  // At night glass holds a little light of its own, so it does not vanish.
  const glow = dark ? { emissive: tint, emissiveIntensity: 0.085 } : {}
  if (useQuality() === 'light') {
    return <meshPhysicalMaterial attach={attach} {...glow} color={tint} transparent opacity={dark ? 0.2 : 0.3} roughness={0.08} clearcoat={1} envMapIntensity={1.5} depthWrite={false} />
  }
  return (
    <meshPhysicalMaterial
      attach={attach} {...glow} color="#ffffff" transmission={1} thickness={thickness} roughness={0.045} ior={1.42} attenuationColor={tint}
      attenuationDistance={dark ? density * 3 : density} specularIntensity={1} envMapIntensity={0.95}
    />
  )
}

/** Cut edges of a glass slab, where the tint gathers. Pair with <Glass attach="material-0"> on extruded shapes. */
export const GlassEdge = ({ tint = '#7fbdf0' }: { tint?: string }) => (
  <meshPhysicalMaterial attach="material-1" color={tint} transparent opacity={0.62} roughness={0.12} clearcoat={1} envMapIntensity={1.3} />
)

/** Long soft streaks that slide along a ribbon: light moving through silk. */
let streaks: THREE.CanvasTexture | null = null
function streakTexture() {
  if (streaks) return streaks
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 64
  const x = c.getContext('2d')!
  x.fillStyle = '#000'
  x.fillRect(0, 0, 1024, 64)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 34; i++) {
    const w = 60 + rnd() * 260
    const px = rnd() * 1024
    const py = 3 + rnd() * 58
    for (const o of [0, -1024]) {
      const g = x.createLinearGradient(px + o, 0, px + o + w, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.85, `rgba(255,255,255,${0.35 + rnd() * 0.6})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = g
      x.fillRect(px + o, py, w, 1 + rnd() * 2)
    }
  }
  streaks = new THREE.CanvasTexture(c)
  streaks.wrapS = streaks.wrapT = THREE.RepeatWrapping
  streaks.anisotropy = 8
  return streaks
}

export function Satin({ color = '#ffffff', flow = 0.06, repeat = 1.5, glow = 0.5, vertexColors = false }: { color?: string; flow?: number; repeat?: number; glow?: number; vertexColors?: boolean }) {
  const still = useContext(Still)
  const paint = useTone()(color)
  const map = useMemo(() => {
    const t = streakTexture().clone()
    t.repeat.set(repeat, 1)
    t.needsUpdate = true
    return t
  }, [repeat])
  useEffect(() => () => map.dispose(), [map])
  useFrame((_, dt) => {
    if (!still) map.offset.x -= Math.min(dt, 0.05) * flow
  })
  return (
    <meshStandardMaterial
      color={paint} vertexColors={vertexColors} roughness={0.27}
      emissive="#ffffff" emissiveMap={map} emissiveIntensity={glow} side={THREE.DoubleSide}
    />
  )
}
