export const LAYOUT = {
  store: { width: 8, depth: 6, height: 3.2 },

  // Estantes en la pared del fondo (7 en total)
  estantesConCajones: 5, // 4 cajones abajo + 3 repisas arriba
  estantesAbiertos: 2,   // 5 repisas abiertas
  estante: { width: 0.95, depth: 0.4, height: 2.0 },
  cajones: 4,
  cajonHeight: 0.22,
  repisasConCajones: 3,
  repisasAbiertos: 5,

  // Mostrador con la caja registradora, entre las vitrinas, con espacio a los lados
  mostrador: { width: 0.6, depth: 0.6, height: 0.95, x: -0.925, z: -0.9 },

  // Caja registradora sobre el mostrador
  caja: { width: 0.42, depth: 0.34, height: 0.16, x: -0.925, z: -0.9 },

  // 3 vitrinas del mismo tamaño, a ras con los estantes del fondo, separadas entre sí
  // (con huecos para que se note cada borde y el espacio de la caja registradora)
  vitrinaCerrada: { width: 1.65, depth: 0.45, height: 0.95, repisas: 3, z: -0.9 },
  vitrinas: [
    { x: -2.2 },
    { x: 0.35 },
    { x: 2.1 },
  ],

  // Rótulo en la pared del fondo (ancho reducido para que no quede sobre la boca del pasillo)
  rotulo: { width: 2.0, height: 0.8, y: 2.5 },
}
