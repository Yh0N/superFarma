const LABELS = { ok: 'Disponible', low: 'Stock bajo', out: 'Sin stock', expired: 'Por vencer' }

export default function Badge({ status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status] || status}</span>
}
