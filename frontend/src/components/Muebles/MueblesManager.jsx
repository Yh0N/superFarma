import { useState, useEffect } from 'react'
import { api } from '../../api/client'
import { showGlobalToast } from '../Common/Toast'
import { MUEBLE_TIPOS, MUEBLE_DEFAULT_SECCIONES, getSecciones, getSlots } from '../../utils/muebles'
import './Muebles.css'

const TIPOS_CREATE = ['estante', 'abierto', 'vitrina']
const TIPOS_COLS    = [...TIPOS_CREATE, 'bodega']

export default function MueblesManager({ muebles, onCreate, onDelete, onRefresh, focus }) {
  const [newTipo,   setNewTipo]   = useState('estante')
  const [newNombre, setNewNombre] = useState('')
  const [busy,      setBusy]      = useState(false)
  const [detalles,  setDetalles]  = useState({})

  useEffect(() => {
    if (!focus?.muebleId) return
    const id = focus.muebleId
    setDetalles((d) => (d[id] ? d : { ...d, [id]: true }))
    api.getMueble(id)
      .then((data) => setDetalles((d) => ({ ...d, [id]: data })))
      .catch(() => {})
    const t = setTimeout(() => {
      document.getElementById(`mueble-card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 250)
    return () => clearTimeout(t)
  }, [focus?.muebleId])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newNombre.trim()) return
    setBusy(true)
    try {
      await onCreate({ tipo: newTipo, nombre: newNombre.trim() })
      setNewNombre('')
      showGlobalToast(`${MUEBLE_TIPOS[newTipo].label} "${newNombre}" creado`, 'success')
    } catch (err) {
      showGlobalToast(err.message, 'error')
    } finally { setBusy(false) }
  }

  const handleDelete = async (m) => {
    if (!confirm(`¿Eliminar "${m.nombre}"? Solo es posible si no tiene productos asignados.`)) return
    try {
      await onDelete(m.id)
      showGlobalToast(`"${m.nombre}" eliminado`, 'success')
    } catch (err) {
      showGlobalToast(err.message, 'error')
    }
  }

  const toggleDetalle = async (m) => {
    if (detalles[m.id]) {
      setDetalles((d) => { const n = { ...d }; delete n[m.id]; return n })
      return
    }
    try {
      const data = await api.getMueble(m.id)
      setDetalles((d) => ({ ...d, [m.id]: data }))
    } catch {}
  }

  return (
    <div className="muebles-page">
      {/* Formulario nuevo mueble */}
      <div className="mueble-create-card">
        <h3 className="mueble-create-title">
          <span className="material-symbols-outlined">add_box</span>
          Agregar mueble
        </h3>
        <form onSubmit={handleCreate} className="mueble-create-form">
          <div className="mueble-tipo-btns">
            {TIPOS_CREATE.map((tipo) => (
              <button
                key={tipo}
                type="button"
                data-tipo={tipo}
                className={`mueble-tipo-btn${newTipo === tipo ? ' active' : ''}`}
                onClick={() => setNewTipo(tipo)}
              >
                <span className="material-symbols-outlined">{MUEBLE_TIPOS[tipo].icon}</span>
                {MUEBLE_TIPOS[tipo].label} <small>({MUEBLE_DEFAULT_SECCIONES[tipo]} secciones)</small>
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <input
              type="text"
              placeholder={`Ej: ${MUEBLE_TIPOS[newTipo].label} A`}
              value={newNombre}
              onChange={(e) => setNewNombre(e.target.value)}
              required
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? '...' : 'Crear'}
            </button>
          </div>
        </form>
      </div>

      <div className="muebles-cols muebles-cols-4">
        {TIPOS_COLS.map((tipo) => {
          const list = muebles.filter((m) => m.tipo === tipo)
          return (
            <div className="muebles-col" key={tipo}>
              <div className={`muebles-col-header ${MUEBLE_TIPOS[tipo].color}`}>
                <span className="material-symbols-outlined">{MUEBLE_TIPOS[tipo].icon}</span>
                {MUEBLE_TIPOS[tipo].label}{tipo === 'estante' ? ' (con cajones)' : ''}{' '}
                <span className="muebles-col-count">{list.length}</span>
              </div>
              {list.length === 0 && (
                <div className="muebles-empty">No hay {MUEBLE_TIPOS[tipo].label.toLowerCase()}s. Crea el primero.</div>
              )}
              {list.map((m) => (
                <MuebleCard
                  key={m.id}
                  mueble={m}
                  detalle={detalles[m.id]}
                  onToggle={() => toggleDetalle(m)}
                  onDelete={() => handleDelete(m)}
                  color={MUEBLE_TIPOS[tipo].color}
                  focus={focus?.muebleId === m.id ? focus : null}
                />
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* Orden visual de los niveles (de arriba hacia abajo), igual que el mueble real:
   - estante: Repisa 0 → 3 repisas → 4 cajones
   - abierto: Repisa 0 → repisas
   - vitrina: niveles de arriba → base (Nivel 1)
   - bodega:  cajas 1-4 */
function buildItems(tipo, secciones, lista) {
  const slots = getSlots(tipo, secciones)
  const item = (s, kind) => ({ seccion: s, label: slots[s - 1], kind, products: lista(s) })

  if (tipo === 'estante') {
    return [8, 7, 6, 5, 4, 3, 2, 1].map((s) => item(s, s === 8 ? 'tope' : s >= 5 ? 'repisa' : 'cajon'))
  }
  if (tipo === 'abierto') {
    const items = [item(secciones, 'tope')]
    for (let s = secciones - 1; s >= 1; s--) items.push(item(s, 'repisa'))
    return items
  }
  if (tipo === 'vitrina') {
    const items = []
    for (let s = secciones; s >= 1; s--) items.push(item(s, s === 1 ? 'nivel-base' : 'nivel'))
    return items
  }
  return [1, 2, 3, 4].map((s) => item(s, 'caja'))
}

function MuebleCard({ mueble, detalle, onToggle, onDelete, color, focus }) {
  const secciones = getSecciones(mueble)
  const esFoco = !!focus
  const seccionFoco = focus?.seccion != null ? String(focus.seccion) : null

  const productosPorSeccion = {}
  if (detalle?.productos) {
    for (const p of detalle.productos) {
      const s = p.seccion || '—'
      if (!productosPorSeccion[s]) productosPorSeccion[s] = []
      productosPorSeccion[s].push(p)
    }
  }
  const lista = (s) => productosPorSeccion[s] || []
  const items = buildItems(mueble.tipo, secciones, lista)
  const esBodega = mueble.tipo === 'bodega'
  const totalProductos = detalle?.productos?.length || mueble.productosCount || 0
  const meta = esBodega
    ? `${totalProductos} producto${totalProductos !== 1 ? 's' : ''}`
    : `${secciones} secciones · ${totalProductos} producto${totalProductos !== 1 ? 's' : ''}`

  return (
    <div id={`mueble-card-${mueble.id}`} className={`mueble-card mueble-card-${color}${esFoco ? ' mueble-card-focus' : ''}`}>
      <div className="mueble-card-header">
        <div className={`mueble-card-icontype mueble-card-icontype-${color}`}>
          <span className="material-symbols-outlined">{MUEBLE_TIPOS[mueble.tipo].icon}</span>
        </div>
        <div className="mueble-card-info">
          <span className="mueble-card-nombre">{mueble.nombre}</span>
          <span className="mueble-card-meta">{meta}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
          <button className="mueble-icon-btn" onClick={onToggle} title="Ver productos">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              {detalle ? 'expand_less' : 'expand_more'}
            </span>
          </button>
          <button className="mueble-icon-btn mueble-icon-btn-danger" onClick={onDelete} title="Eliminar">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
          </button>
        </div>
      </div>

      <div className={`furn-body furn-${mueble.tipo}`}>
        {esBodega && (
          <div className="furn-bodega-single">
            <div className="furn-bar-head">
              <span className="furn-bar-label">Bodega</span>
              {detalle?.productos?.length > 0 && (
                <span className="furn-bar-count">{detalle.productos.length}</span>
              )}
            </div>
            <FurnProds products={detalle?.productos || []} />
          </div>
        )}

        {mueble.tipo === 'vitrina' && (
          <div className="furn-vitrina">
            {items.map((it) => (
              <div key={it.seccion} className={`furn-nivel${it.kind === 'nivel-base' ? ' furn-nivel-base' : ''}${String(it.seccion) === seccionFoco ? ' furn-bar-focus' : ''}`}>
                <div className="furn-bar-head">
                  <span className="furn-bar-label">{it.label}</span>
                  {it.products.length > 0 && <span className="furn-bar-count">{it.products.length}</span>}
                </div>
                <FurnProds products={it.products} focusNombre={esFoco ? focus.nombre : null} />
              </div>
            ))}
          </div>
        )}

        {(mueble.tipo === 'estante' || mueble.tipo === 'abierto') && (
          <div className="furn-stack">
            {items.map((it) => (
              <div key={it.seccion} className={`furn-bar furn-${it.kind}${String(it.seccion) === seccionFoco ? ' furn-bar-focus' : ''}`}>
                <div className="furn-bar-head">
                  <span className="furn-bar-label">{it.label}</span>
                  {it.products.length > 0 && <span className="furn-bar-count">{it.products.length}</span>}
                </div>
                <FurnProds products={it.products} focusNombre={esFoco ? focus.nombre : null} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function FurnProds({ products, focusNombre }) {
  if (products.length === 0) return <span className="furn-bar-empty">vacío</span>
  return (
    <div className="furn-bar-prods">
      {products.map((p) => (
        <span
          key={p.id}
          className={`furn-prod${focusNombre && p.nombre === focusNombre ? ' furn-prod-focus' : ''}`}
          title={p.nombre}
        >
          {p.nombre.length > 22 ? p.nombre.slice(0, 21) + '…' : p.nombre}
        </span>
      ))}
    </div>
  )
}
