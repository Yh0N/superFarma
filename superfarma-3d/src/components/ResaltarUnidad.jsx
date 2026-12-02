import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import { LAYOUT } from '../config/layout.js'

export default function ResaltarUnidad({ unit }) {
  const mat = useRef()
  const light = useRef()

  useFrame(({ clock }) => {
    const k = Math.sin(clock.elapsedTime * 4)
    if (mat.current) mat.current.emissiveIntensity = 1.4 + k * 0.4
    if (light.current) light.current.intensity = 5 + k * 1.5
  })

  const W = unit.kind === 'estante' ? 0.95 : unit.width
  const H = unit.kind === 'estante' ? 2.0 : unit.height
  const D = unit.kind === 'estante' ? 0.4 : LAYOUT.vitrinaCerrada.depth

  return (
    <group position={unit.position} rotation={unit.rotation}>
      {/* Caja roja que envuelve todo el mueble */}
      <mesh position={[0, H / 2, 0]}>
        <boxGeometry args={[W + 0.08, H + 0.08, D + 0.08]} />
        <meshStandardMaterial
          ref={mat}
          color="#00C2B5"
          emissive="#00C2B5"
          emissiveIntensity={1.4}
          transparent
          opacity={0.15}
          toneMapped={false}
        />
        <Edges color="#00C2B5" />
      </mesh>
      {/* Techo rojo brillante arriba del mueble */}
      <mesh position={[0, H + 0.025, 0]}>
        <boxGeometry args={[W + 0.1, 0.05, D + 0.1]} />
        <meshBasicMaterial color="#00C2B5" toneMapped={false} />
      </mesh>
      {/* Luz roja que ilumina la zona */}
      <pointLight ref={light} color="#00C2B5" intensity={5} distance={7} decay={2} position={[0, H, 0]} />
    </group>
  )
}
