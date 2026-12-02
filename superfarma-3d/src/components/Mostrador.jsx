import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'
import { LAYOUT } from '../config/layout.js'

export default function Mostrador() {
  const m = LAYOUT.mostrador

  return (
    <group position={[m.x, 0, m.z]}>
      {/* Cuerpo del mostrador */}
      <Box position={[0, m.height / 2, 0]} size={[m.width, m.height, m.depth]} color={COLORS.estructura} />
      {/* Panel frontal un poco más oscuro para que se lea la forma */}
      <Box position={[0, m.height / 2, m.depth / 2 - 0.008]} size={[m.width, m.height - 0.04, 0.016]} color={COLORS.panel} />
      {/* Tablero superior */}
      <Box position={[0, m.height + 0.025, 0]} size={[m.width + 0.08, 0.05, m.depth + 0.08]} color={COLORS.estructura} />
    </group>
  )
}
