import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'
import { LAYOUT } from '../config/layout.js'

function Glass({ position, size }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={COLORS.vidrio}
        transparent
        opacity={0.14}
        roughness={0.05}
        metalness={0.15}
      />
    </mesh>
  )
}

export default function VitrinaCerrada({ x = 0, z, width, height, repisas, rotation = [0, 0, 0] }) {
  const v = LAYOUT.vitrinaCerrada
  const w = width || v.width
  const d = v.depth
  const h = height || v.height
  const nRepisas = repisas ?? v.repisas
  const t = 0.025
  const gt = 0.015

  // La base cuenta como primera repisa; las internas reparten los huecos
  // equitativamente entre la base (0.1) y la tapa (h - 0.1)
  const yBase = 0.1
  const yTapa = h - 0.1
  const gap = (yTapa - yBase) / (nRepisas + 1)
  const repisaYs = []
  for (let i = 0; i < nRepisas; i++) {
    repisaYs.push(yBase + gap * (i + 1))
  }

  return (
    <group position={[x, 0, z ?? v.z]} rotation={rotation}>
      {/* Base y tapa */}
      <Box position={[0, 0.05, 0]} size={[w + 0.08, 0.1, d + 0.08]} color={COLORS.estructura} />
      <Box position={[0, h - 0.05, 0]} size={[w + 0.08, 0.1, d + 0.08]} color={COLORS.estructura} />

      {/* Esquinas / columnas del marco */}
      <Box position={[w / 2 - t / 2, h / 2, 0]} size={[t, h, d]} color={COLORS.estructura} />
      <Box position={[-w / 2 + t / 2, h / 2, 0]} size={[t, h, d]} color={COLORS.estructura} />

      {/* Vidrio: frente, atrás y laterales */}
      <Glass position={[0, h / 2, d / 2 - gt / 2]} size={[w - 2 * t, h - 0.12, gt]} />
      <Glass position={[0, h / 2, -d / 2 + gt / 2]} size={[w - 2 * t, h - 0.12, gt]} />
      <Glass position={[w / 2 - t - gt / 2, h / 2, 0]} size={[gt, h - 0.12, d - 2 * gt]} />
      <Glass position={[-w / 2 + t + gt / 2, h / 2, 0]} size={[gt, h - 0.12, d - 2 * gt]} />

      {/* 4 repisas internas */}
      {repisaYs.map((y, i) => (
        <Box key={i} position={[0, y, 0]} size={[w - 2 * t, 0.02, d - 2 * t]} color={COLORS.madera} />
      ))}
    </group>
  )
}
