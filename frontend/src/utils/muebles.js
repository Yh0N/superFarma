export const MUEBLE_TIPOS = {
  estante: { label: 'Estante', icon: 'shelves', color: 'estante' },
  abierto: { label: 'Estante abierto', icon: 'shelves', color: 'abierto' },
  vitrina: { label: 'Vitrina', icon: 'storefront', color: 'vitrina' },
  bodega:  { label: 'Bodega',  icon: 'warehouse', color: 'bodega' },
}

export const MUEBLE_DEFAULT_SECCIONES = { estante: 8, abierto: 6, vitrina: 4, bodega: 0 }

export function getSecciones(m) {
  return (m && m.secciones) || MUEBLE_DEFAULT_SECCIONES[m?.tipo] || 0
}

/* Niveles de cada mueble, igual que el modelado 3D:
   - estante (con cajones): Repisa 0 · Repisa 1-3 · Cajón 1-4 (arriba → abajo)
   - abierto:               Repisa 0 · Repisa 1..n-1 (arriba → abajo)
   - vitrina:               Nivel 1..n (la base cuenta como Nivel 1)
   - bodega:                sin niveles (una sola ubicación) */
export function getSlots(tipo, secciones) {
  const n = secciones || MUEBLE_DEFAULT_SECCIONES[tipo] || 0
  if (tipo === 'estante') {
    return [
      ...Array.from({ length: 4 }, (_, i) => `Cajón ${4 - i}`),
      ...Array.from({ length: 3 }, (_, i) => `Repisa ${3 - i}`),
      'Repisa 0',
    ]
  }
  if (tipo === 'abierto') {
    const repisas = Math.max(n - 1, 0)
    return [...Array.from({ length: repisas }, (_, i) => `Repisa ${repisas - i}`), 'Repisa 0']
  }
  if (tipo === 'bodega') return []
  return Array.from({ length: n }, (_, i) => `Nivel ${i + 1}`)
}

export function seccionLabel(tipo, secciones, s) {
  if (!s) return ''
  const slots = getSlots(tipo, secciones)
  return slots[s - 1] || `S${s}`
}
