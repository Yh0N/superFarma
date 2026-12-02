import { useState, useEffect, useCallback } from 'react'
import Modal from '../Common/Modal'
import { api } from '../../api/client'
import { fmtDate } from '../../utils/format'

export default function LoteManager({ open, onClose, product, onStockChange }) {
  const [lotes,  setLotes]  = useState([])
  const [form,   setForm]   = useState({ cantidad: 0, vencimiento: '', notas: '' })
  const [busy,   setBusy]   = useState(false)

  const load = useCallback(async () => {
    if (!product) return
    const data = await api.getLotes(product.id)
    setLotes(data)
  }, [product])

  useEffect(() => { if (open) load() }, [open, load])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const addLote = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.createLote(product.id, { ...form, cantidad: Number(form.cantidad) })
      setForm({ cantidad: 0, vencimiento: '', notas: '' })
      await load()
      onStockChange?.()
    } finally { setBusy(false) }
  }

  const delLote = async (id) => {
    if (!confirm('¿Eliminar este lote?')) return
    await api.deleteLote(id)
    await load()
    onStockChange?.()
  }

  const totalLotes = lotes.reduce((s, l) => s + l.cantidad, 0)

  if (!product) return null

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const loteStatus = (l) => {
    if (!l.vencimiento) return 'empty'
    const d = new Date(l.vencimiento + 'T00:00:00')
    if (d <= today) return 'expired'
    if ((d - today) / 86400000 <= 30) return 'soon'
    return 'ok'
  }

  return (
    <Modal open={open} onClose={onClose}>
      <h2 className="modal-h2">
        <span className="material-symbols-outlined">layers</span>
        Gestión de Lotes
      </h2>

      <div className="lote-product-header">
        <span className="lote-product-meta">{product.nombre}</span>
        <span className="lote-total-pill">Total: {totalLotes} {product.unidad || 'Unid.'}</span>
      </div>

      {lotes.length > 0 && (
        <div className="lotes-table-wrapper">
          <table className="lotes-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cantidad</th>
                <th>Vencimiento</th>
                <th>Estado</th>
                <th>Notas</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lotes.map((l, i) => {
                const st = loteStatus(l)
                return (
                  <tr key={l.id} className={i === 0 ? 'lote-fifo-row' : ''}>
                    <td>{i + 1}{i === 0 && <span className="lote-fifo-tag">FIFO</span>}</td>
                    <td className={l.cantidad === 0 ? 'lote-qty-zero' : 'lote-qty'}>{l.cantidad}</td>
                    <td className={st === 'expired' ? 'lote-date-expired' : st === 'soon' ? 'lote-date-soon' : ''}>
                      {l.vencimiento ? fmtDate(l.vencimiento) : <span className="lote-no-date">Sin fecha</span>}
                    </td>
                    <td><span className={`lote-badge lote-badge-${st}`}>{
                      { ok: 'OK', soon: 'Pronto', expired: 'Vencido', empty: 'Sin fecha' }[st]
                    }</span></td>
                    <td>{l.notas && <span className="lote-notes">{l.notas}</span>}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => delLote(l.id)}>
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>delete</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {lotes.length === 0 && (
        <div className="lotes-empty">
          <span className="material-symbols-outlined" style={{ fontSize: 36, color: '#4DD3C8' }}>layers</span>
          <p>No hay lotes registrados. Agrega el primero.</p>
        </div>
      )}

      <form onSubmit={addLote}>
        <p style={{ fontSize: 12, fontWeight: 700, color: '#00837B', marginBottom: 12 }}>Agregar nuevo lote</p>
        <div className="form-grid">
          <div className="form-group">
            <label>Cantidad</label>
            <input type="number" min={1} value={form.cantidad} onChange={(e) => setForm((f) => ({ ...f, cantidad: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Fecha vencimiento</label>
            <input type="date" value={form.vencimiento} onChange={set('vencimiento')} />
          </div>
          <div className="form-group full">
            <label>Notas</label>
            <input type="text" placeholder="Proveedor, número de lote..." value={form.notas} onChange={set('notas')} />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-light" onClick={onClose}>Cerrar</button>
          <button type="submit" className="btn btn-success" disabled={busy}>
            {busy ? 'Guardando...' : 'Agregar lote'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
