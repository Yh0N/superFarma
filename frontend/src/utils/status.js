export function getStatus(p) {
  if (!p) return 'ok'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (p.vencimiento) {
    const exp = new Date(p.vencimiento + 'T00:00:00')
    const days = (exp - today) / 86400000
    if (days <= 30) return 'expired'
  }
  if (p.stock === 0) return 'out'
  if (p.stock <= (p.stockMin || 5)) return 'low'
  return 'ok'
}
