export const fmtPrice = (n) =>
  n != null
    ? new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n)
    : '—'

export const fmtDate = (d) => {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}

export const productName = (p) =>
  p && p.nombre ? (p.concentracion ? `${p.nombre} ${p.concentracion}` : p.nombre) : ''
