import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import type { Path } from '../geometry'
import { Glass, Metal, Porcelain, palette, useQuality } from '../materials'
import { Beads, Ribbon } from '../parts'
import { ProductCamera, Studio } from '../Studio'
import type { SceneProps } from '../types'

const S = 1.25
const Y = 2.15
const BAR = 0.13

/** A closed ribbon that passes through the frame twice. */
const loop = (shift: number): Path => (t, out) => {
  const a = t * Math.PI * 2
  return out.set(2.35 * Math.cos(a), Y + 0.15 + 0.95 * Math.sin(2 * a) + shift, 1.75 * Math.sin(a) + shift * 0.6)
}

/** Data as a ribbon, backend as a frame. Neither shape works without the other. */
export function AboutScene({ progress }: SceneProps) {
  const full = useQuality() === 'full'
  const bands = useMemo(() => [
    { path: loop(0), colors: [palette.blue, palette.cyan, palette.blue, '#7fb0fb', palette.blue], w: 0.4 },
    { path: loop(0.2), colors: ['#ffffff', '#dceeff', '#ffffff', '#e4f3fc', '#ffffff'], w: 0.3 },
    { path: loop(-0.2), colors: [palette.lavender, '#c9c0ff', palette.lavender, palette.cyan, palette.lavender], w: 0.3 },
  ], [])
  const bars = useMemo(() => {
    const out: { p: [number, number, number]; s: [number, number, number] }[] = []
    for (const a of [-S, S]) for (const b of [-S, S]) {
      out.push({ p: [0, Y + a, b], s: [S * 2 + BAR, BAR, BAR] }, { p: [a, Y, b], s: [BAR, S * 2 + BAR, BAR] }, { p: [a, Y + b, 0], s: [BAR, BAR, S * 2 + BAR] })
    }
    return out
  }, [])
  return (
    <>
      <Studio reach={6} />
      <ProductCamera view={{ target: [0, 1.92, 0], box: [6.5, 6.1], yaw: 28, pitch: 16 }} progress={progress} sway={4.2} />
      <RoundedBox args={[3.5, 0.18, 3.5]} radius={0.06} position={[0, 0.09, 0]} castShadow receiveShadow><Porcelain /></RoundedBox>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x * S, 0.52, z * S]} castShadow><cylinderGeometry args={[0.045, 0.045, 0.72, 20]} /><Metal /></mesh>
      )))}
      {bars.map((b, i) => <RoundedBox key={i} args={b.s} radius={0.05} position={b.p} castShadow receiveShadow><Porcelain color="#fafcff" /></RoundedBox>)}
      {[0.95, -0.95].map((y) => (
        <RoundedBox key={y} args={[S * 2 - 0.2, 0.09, S * 2 - 0.2]} radius={0.04} position={[0, Y + y, 0]}><Glass tint="#bfe3f8" density={1.4} /></RoundedBox>
      ))}
      {bands.map((b, i) => <Ribbon key={i} path={b.path} colors={b.colors} segments={300} repeat={3} section={(t) => [b.w, 0.035, Math.sin(t * Math.PI * 2) * 0.7]} />)}
      <Beads paths={[bands[0].path, bands[2].path]} count={full ? 34 : 18} speed={0.05} size={0.042} />
      <mesh position={[0, Y, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, S * 2 - 0.6, 20]} /><Metal roughness={0.14} /></mesh>
      <mesh position={[0, Y, 0]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.42, 0.05, 24, 80]} /><Metal roughness={0.12} /></mesh>
    </>
  )
}
