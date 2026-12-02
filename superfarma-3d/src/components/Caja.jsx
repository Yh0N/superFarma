import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'
import { LAYOUT } from '../config/layout.js'

export default function Caja() {
  const c = LAYOUT.caja
  return (
    <group position={[c.x, LAYOUT.mostrador.height + 0.05, c.z]}>
      {/* Base */}
      <Box position={[0, c.height / 2, 0]} size={[c.width, c.height, c.depth]} color={COLORS.madera} />
      {/* Pantalla */}
      <Box position={[0, c.height + 0.06, -0.05]} size={[0.26, 0.12, 0.02]} color="#151515" />
      {/* Teclado */}
      <Box position={[0, c.height + 0.02, 0.06]} size={[0.3, 0.02, 0.16]} color={COLORS.costura} />
    </group>
  )
}
