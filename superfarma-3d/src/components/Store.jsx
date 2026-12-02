import Estante from './Estante.jsx'
import Mostrador from './Mostrador.jsx'
import Caja from './Caja.jsx'
import Rotulo from './Rotulo.jsx'
import Pasillo from './Pasillo.jsx'
import CajasBodega from './CajasBodega.jsx'
import ResaltarUnidad from './ResaltarUnidad.jsx'
import VitrinaCerrada from './VitrinaCerrada.jsx'
import { Box } from './Box.jsx'
import { COLORS } from '../config/colors.js'
import { LAYOUT } from '../config/layout.js'
import { UNITS } from '../config/units.js'

export default function Store({ openDrawer, bodega, highlightUnit }) {
  const { width, depth, height } = LAYOUT.store
  const highlight = highlightUnit ? UNITS.find((u) => u.name === highlightUnit) : null

  return (
    <group rotation={[0, -Math.PI / 2, 0]}>
      {/* Piso */}
      <Box position={[0, -0.05, 0]} size={[width, 0.1, depth]} color={COLORS.piso} roughness={0.9} />

      {/* Paredes: atrás, izquierda y la NUEVA izquierda (frente girado); se quita la que quedó al frente.
          La de atrás queda partida: el tramo z 1..3 es la boca (hueco de 2 m) del pasillo. */}
      <Box position={[0, height / 2, -depth / 2]} size={[width, height, 0.12]} color={COLORS.pared} />
      <Box position={[-width / 2, height / 2, -1]} size={[0.12, height, 4]} color={COLORS.pared} />
      <Box position={[0, height / 2, depth / 2]} size={[width, height, 0.12]} color={COLORS.pared} />

      {/* Pasillo: cubo nuevo de ~4 m de largo por 3 m de ancho, sin techo, pegado a la pared de atrás por la izquierda */}
      <Pasillo />
      {/* Cajas de la bodega: se encienden en rojo cuando un medicamento está en bodega */}
      <CajasBodega active={bodega} />

      {/* Mueble completo encendido en rojo */}
      {highlight && <ResaltarUnidad unit={highlight} />}

      {/* Estantes y vitrinas desde el config de muebles */}
      {UNITS.map((u, i) =>
        u.kind === 'estante' ? (
          <Estante
            key={u.name}
            id={u.name}
            type={u.type}
            position={u.position}
            rotation={u.rotation}
            color={u.color}
            repisas={u.repisas}
            openDrawer={openDrawer}
          />
        ) : (
          <VitrinaCerrada
            key={u.name}
            x={u.position[0]}
            z={u.position[2]}
            width={u.width}
            height={u.height}
            repisas={u.repisas}
            rotation={u.rotation}
          />
        )
      )}

      {/* Mostrador + vitrinas */}
      <Mostrador />

      {/* Caja registradora */}
      <Caja />

      {/* Rótulo en la pared de atrás (antes pared izquierda) */}
      <Rotulo x={-3.9} z={0} rotation={[0, Math.PI / 2, 0]} />
    </group>
  )
}
