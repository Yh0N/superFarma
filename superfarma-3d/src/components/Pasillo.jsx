import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'
import { LAYOUT } from '../config/layout.js'

export default function Pasillo() {
  const h = LAYOUT.store.height
  return (
    <group>
      {/* Piso */}
      <Box position={[-6, -0.05, 1.5]} size={[4, 0.1, 3]} color={COLORS.piso} roughness={0.9} />
      {/* Pared del fondo (extremo) */}
      <Box position={[-8, h / 2, 1.5]} size={[0.12, h, 3]} color={COLORS.pared} />
      {/* Pared izquierda */}
      <Box position={[-6, h / 2, 3]} size={[4, h, 0.12]} color={COLORS.pared} />
      {/* Pared derecha */}
      <Box position={[-6, h / 2, 0]} size={[4, h, 0.12]} color={COLORS.pared} />
    </group>
  )
}
