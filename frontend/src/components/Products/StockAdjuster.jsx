import { useState } from 'react'
import Modal from '../Common/Modal'

const PRESETS = [-10, -5, -1, +1, +5, +10, +20, +50]

export default function StockAdjuster({ open, onClose, product, onAdjust }) {
  const [qty,   setQty]   = useState(0)
  const [motivo, setMotivo] = useState('')
  const [busy,  setBusy]  = useState(false)

  if (!product) return null

  const submit = async (e) => {
    e.preventDefault()
    if (qty === 0) return
    setBusy(true)
    try {
      await onAdjust(product.id, qty, motivo)
      setQty(0); setMotivo('')
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <h2 className="modal-h2">
        <span className="material-symbols-outlined">inventory</span>
        Ajustar stock
      </h2>

      <div className="stock-info">
        <p className="product-name">{product.nombre}</p>
        <p className="current-label">Stock actual</p>
        <p className="current">{product.stock}<span className="current-unit">{product.unidad || 'Unid.'}</span></p>
      </div>

      <div className="adj-btns">
        {PRESETS.map((n) => (
          <button key={n} type="button" className="adj-btn"
            style={n < 0 ? { color: '#00837B' } : { color: '#15803d' }}
            onClick={() => setQty((q) => q + n)}>
            {n > 0 ? `+${n}` : n}
          </button>
        ))}
      </div>

      <form onSubmit={submit}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label>Cantidad a ajustar</label>
          <input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))}
            style={{ textAlign: 'center', fontSize: 20, fontWeight: 800 }} />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Motivo</label>
          <input type="text" placeholder="Entrada, salida, ajuste..." value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-light" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={busy || qty === 0}>
            {busy ? 'Guardando...' : `Aplicar (${qty > 0 ? '+' : ''}${qty})`}
          </button>
        </div>
      </form>
    </Modal>
  )
}
