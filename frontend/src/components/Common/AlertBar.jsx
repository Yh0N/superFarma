import { getStatus } from '../../utils/status'

export default function AlertBar({ products }) {
  const alerts = products.filter(p => ['low','out','expired'].includes(getStatus(p)))
  if (!alerts.length) return null

  const out     = alerts.filter(p => getStatus(p) === 'out').length
  const low     = alerts.filter(p => getStatus(p) === 'low').length
  const expired = alerts.filter(p => getStatus(p) === 'expired').length

  return (
    <div className="alert-bar">
      <span className="material-symbols-outlined">warning</span>
      <span>
        <strong>{alerts.length} producto{alerts.length !== 1 ? 's' : ''} requieren atención:</strong>
        {out     > 0 && <> &nbsp;{out} agotado{out !== 1 ? 's' : ''}</>}
        {low     > 0 && <> · {low} con stock bajo</>}
        {expired > 0 && <> · {expired} vencido{expired !== 1 ? 's' : ''} o por vencer</>}
      </span>
    </div>
  )
}
