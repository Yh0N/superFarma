import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'

const T = 0.025

function GlowBox({ size, position }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#00C2B5" toneMapped={false} />
    </mesh>
  )
}

function Drawers({ W, D, count, h, openIndex }) {
  const refs = useRef([])

  useFrame((_, delta) => {
    refs.current.forEach((g, i) => {
      if (!g) return
      const target = i === openIndex ? 0.3 : 0
      g.position.z = THREE.MathUtils.damp(g.position.z, target, 3.5, delta)
    })
  })

  const mt = 0.02
  const w = W - 0.07
  const h2 = h - 0.012
  const d = D - 0.07

  const items = []
  for (let i = 0; i < count; i++) {
    items.push(
      <group
        key={`d${i}`}
        position={[0, i * h + h / 2, 0]}
        ref={(el) => (refs.current[i] = el)}
      >
        {/* Fondo */}
        <Box position={[0, -h2 / 2 + mt / 2, 0]} size={[w, mt, d]} color={COLORS.madera} />
        {/* Frente */}
        <Box position={[0, 0, d / 2 - mt / 2]} size={[w, h2, mt]} color={COLORS.madera} />
        {/* Atrás */}
        <Box position={[0, 0, -d / 2 + mt / 2]} size={[w, h2, mt]} color={COLORS.madera} />
        {/* Laterales */}
        <Box position={[w / 2 - mt / 2, 0, 0]} size={[mt, h2, d - 2 * mt]} color={COLORS.madera} />
        <Box position={[-w / 2 + mt / 2, 0, 0]} size={[mt, h2, d - 2 * mt]} color={COLORS.madera} />

        {/* Interior hueco, solo la base alumbra en rojo */}
        <GlowBox position={[0, -h2 / 2 + mt + 0.004, 0]} size={[w - 2 * mt, 0.008, d - 2 * mt]} />
      </group>
    )
  }
  return items
}

function Boards({ W, D, ys, color }) {
  return ys.map((y, i) => (
    <Box key={`b${i}`} position={[0, y, 0]} size={[W, T, D]} color={color || COLORS.estructura} />
  ))
}

export default function Estante({ id, type = 'cajones', position = [0, 0, 0], rotation = [0, 0, 0], openDrawer, color, repisas = 5 }) {
  const W = 0.95
  const D = 0.4
  const H = 2.0

  const C = color || COLORS.estructura

  const openIndex = openDrawer && openDrawer.id === id ? openDrawer.index : -1

  const side = [T, H, D]
  const back = [W, H, T]
  const top = [W, T, D]

  return (
    <group position={position} rotation={rotation}>
      {/* Paneles laterales */}
      <Box position={[-W / 2 + T / 2, H / 2, 0]} size={side} color={C} />
      <Box position={[W / 2 - T / 2, H / 2, 0]} size={side} color={C} />
      {/* Panel trasero */}
      <Box position={[0, H / 2, -D / 2 + T / 2]} size={back} color={C} />
      {/* Tapa superior */}
      <Box position={[0, H - T / 2, 0]} size={top} color={C} />

      {type === 'cajones' ? (
        <>
          <Drawers W={W} D={D} count={4} h={0.22} openIndex={openIndex} />
          <Boards W={W} D={D} ys={[0.92, 1.3, 1.68]} />
        </>
      ) : (
        <Boards
          W={W}
          D={D}
          ys={Array.from({ length: repisas }, (_, i) => ((i + 1) * H) / (repisas + 1))}
          color={C}
        />
      )}
    </group>
  )
}
