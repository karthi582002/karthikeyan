import type { ThreeElements } from '@react-three/fiber'

type Place = Pick<ThreeElements['group'], 'position'>
const Snow = () => <meshStandardMaterial color="#f6faff" roughness={0.85} />
const Matte = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={0.7} />

/** A paper-cone pine with snow on each tier. */
export function Pine({ height = 2, star = false, ...rest }: Place & { height?: number; star?: boolean }) {
  return (
    <group {...rest} scale={height / 2.2}>
      <mesh position-y={0.15} castShadow><cylinderGeometry args={[0.1, 0.12, 0.3, 16]} /><Matte color="#8a6246" /></mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position-y={0.62 + i * 0.5}>
          <mesh castShadow receiveShadow><coneGeometry args={[0.72 - i * 0.17, 0.82, 40]} /><Matte color={['#2f7d5b', '#38906a', '#43a279'][i]} /></mesh>
          <mesh position-y={0.2}><coneGeometry args={[0.39 - i * 0.09, 0.45, 40]} /><Snow /></mesh>
        </group>
      ))}
      {star && <mesh position-y={2.16} castShadow><octahedronGeometry args={[0.15, 0]} /><meshStandardMaterial color="#f2c14e" emissive="#f2a93b" emissiveIntensity={0.5} metalness={0.4} roughness={0.25} /></mesh>}
    </group>
  )
}

export function Snowman(props: Place) {
  return (
    <group {...props} rotation-y={-0.35}>
      {[[0.42, 0.36], [0.31, 0.96], [0.22, 1.42]].map(([r, y]) => <mesh key={y} position-y={y} castShadow receiveShadow><sphereGeometry args={[r, 36, 24]} /><Snow /></mesh>)}
      <mesh position={[0, 1.4, 0.26]} rotation-x={Math.PI / 2}><coneGeometry args={[0.035, 0.2, 14]} /><Matte color="#e8853d" /></mesh>
      {[-0.075, 0.075].map((x) => <mesh key={x} position={[x, 1.48, 0.195]}><sphereGeometry args={[0.024, 12, 10]} /><Matte color="#273142" /></mesh>)}
      <mesh position-y={1.23} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.2, 0.05, 14, 40]} /><Matte color="#c93a46" /></mesh>
      <mesh position={[0.13, 1.08, 0.24]} rotation-z={0.2} castShadow><boxGeometry args={[0.09, 0.3, 0.05]} /><Matte color="#c93a46" /></mesh>
      <mesh position-y={1.64} castShadow><cylinderGeometry args={[0.27, 0.27, 0.03, 32]} /><Matte color="#273142" /></mesh>
      <mesh position-y={1.78} castShadow><cylinderGeometry args={[0.165, 0.175, 0.28, 32]} /><Matte color="#273142" /></mesh>
    </group>
  )
}

/** Hung on the corner of the dashboard. */
export function Hat(props: Place) {
  return (
    <group {...props} rotation-z={0.3}>
      <mesh rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.4, 0.12, 20, 48]} /><Snow /></mesh>
      <mesh position-y={0.42} castShadow><coneGeometry args={[0.4, 0.85, 40]} /><Matte color="#c93a46" /></mesh>
      <mesh position-y={0.88} castShadow><sphereGeometry args={[0.13, 24, 18]} /><Snow /></mesh>
    </group>
  )
}
