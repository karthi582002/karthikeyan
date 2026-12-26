import { useEffect, useMemo, useRef, type Ref } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { tone, useLook } from './materials'

/** Small screens frame less of a scene, and need larger lettering in it. */
export const useNarrow = () => useThree((s) => s.size.width < 900)

/** A texture drawn once with the 2D canvas, in the site typeface. */
export function useDrawn(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, deps: unknown[]) {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => map.dispose(), [map])
  return map
}

export const font = (px: number, weight = 600) => `${weight} ${px}px "Manrope Variable", sans-serif`
const PX = 56
let ruler: CanvasRenderingContext2D | null = null
const widthOf = (text: string) => {
  ruler ??= document.createElement('canvas').getContext('2d')!
  ruler.font = font(PX, 650)
  return ruler.measureText(text).width
}

/**
 * A name tag that always faces the viewer. `stem` drops a line from the tag to
 * the thing it names; `front` keeps it readable over whatever passes by.
 */
export function Tag({ text, dot, size = 0.19, stem = 0, front = true, position, ref }: {
  text: string; dot?: string; size?: number; stem?: number; front?: boolean; position?: [number, number, number]; ref?: Ref<THREE.Sprite>
}) {
  const { dark, festive } = useLook()
  const narrow = useNarrow()
  const own = useRef<THREE.Sprite>(null)
  const s = size * (narrow ? 1.3 : 1)
  const lead = dot ? 78 : 40
  const w = Math.ceil(widthOf(text)) + lead + 40
  const h = 104
  const map = useDrawn(w, h, (x) => {
    x.beginPath()
    x.roundRect(3, 3, w - 6, h - 6, 30)
    x.fillStyle = dark ? '#1d2a40' : '#ffffff'
    x.fill()
    x.lineWidth = 3
    x.strokeStyle = dark ? '#3c4f70' : '#cbd8ea'
    x.stroke()
    if (dot) {
      x.beginPath()
      x.arc(46, h / 2, 13, 0, Math.PI * 2)
      x.fillStyle = tone(dot, festive)
      x.fill()
    }
    x.font = font(PX, 650)
    x.fillStyle = dark ? '#eef3fb' : '#26344a'
    x.textBaseline = 'middle'
    x.fillText(text, lead, h / 2 + 3)
  }, [text, dot, dark, festive, w])
  return (
    <group position={position}>
      {stem > 0 && (
        <>
          <mesh position-y={-stem / 2}><cylinderGeometry args={[0.009, 0.009, stem, 6]} /><meshBasicMaterial color={dark ? '#5d7398' : '#a9bbd4'} toneMapped={false} /></mesh>
          <mesh position-y={-stem}><sphereGeometry args={[0.035, 12, 10]} /><meshBasicMaterial color={dark ? '#8fa6cc' : '#7f96b8'} toneMapped={false} /></mesh>
        </>
      )}
      <sprite ref={ref ?? own} scale={[(w / PX) * s, (h / PX) * s, 1]} renderOrder={front ? 10 : 2}>
        <spriteMaterial map={map} transparent depthTest={!front} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  )
}
