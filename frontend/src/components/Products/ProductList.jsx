import { useState, useMemo } from 'react'
import { Edit3, PackagePlus, Layers, X, Package } from 'lucide-react'
import { getStatus } from '../../utils/status'
import { fmtPrice, fmtDate, productName } from '../../utils/format'
import Badge from '../Common/Badge'
import { INVIMA_ESTADOS, invimaLabel, STATUS_LABELS } from '../../utils/constants'
import { seccionLabel } from '../../utils/muebles'
import { scoreProduct, searchProducts, exactHitExists, buildSegments } from '../../utils/search'
import './Products.css'
import '../Muebles/Muebles.css'

const STATUS_COLORS = { ok: '#15803d', low: '#d97706', out: '#dc2626', expired: '#00837B' }

const HL = ({ text, query }) => {
  const parts = buildSegments(text, query)
  return (
    <>
      {parts.map((s, i) => s.hit
        ? <mark key={i} className="inv-mark">{s.text}</mark>
        : <span key={i}>{s.text}</span>
      )}
    </>
  )
}

export default function ProductList({ products, onEdit, onStock, onLotes, onDelete }) {
  const [search,       setSearch]       = useState('')
  const [suggOpen,     setSuggOpen]     = useState(false)
  const [filterInvima, setFilterInvima] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [sortKey,      setSortKey]      = useState('nombre')
  const [sortAsc,      setSortAsc]      = useState(true)

  const suggestions = useMemo(() =>
    search ? searchProducts(products, search, 6).results : [],
    [products, search]
  )

  const showCorrection = useMemo(() =>
    !!search && suggestions.length > 0 && !exactHitExists(products, search),
    [products, search, suggestions]
  )

  const filtered = useMemo(() => {
    let list
    if (search) {
      const scored = products
        .map(p => ({ p, score: scoreProduct(p, search) }))
        .filter(s => s.score > 0)
      scored.sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre))
      list = scored.map(s => s.p)
    } else {
      list = [...products]
    }

    if (filterInvima) list = list.filter((p) => (p.invimaEstado || 'vigente') === filterInvima)
    if (filterStatus) list = list.filter((p) => getStatus(p) === filterStatus)

    if (!search) {
      list.sort((a, b) => {
        let va = a[sortKey], vb = b[sortKey]
        if (typeof va === 'string') { va = va.toLowerCase(); vb = (vb || '').toLowerCase() }
        return (va < vb ? -1 : va > vb ? 1 : 0) * (sortAsc ? 1 : -1)
      })
    }
    return list
  }, [products, search, filterInvima, filterStatus, sortKey, sortAsc])

  const sort = (key) => {
    if (sortKey === key) setSortAsc(!sortAsc)
    else { setSortKey(key); setSortAsc(true) }
  }

  return (
    <div className="table-wrapper">
      <div className="table-section-header">
        <span className="table-section-title">Inventario General</span>
        <div className="table-section-actions">
          <div style={{ position: 'relative' }}>
            <span className="material-symbols-outlined" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 16, color: '#8C8474', pointerEvents: 'none' }}>search</span>
            <input
              type="text"
              placeholder="Buscar nombre, código..."
              className="table-section-btn inv-search"
              style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 7, paddingBottom: 7, width: 240, outline: 'none' }}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSuggOpen(true) }}
              onFocus={() => setSuggOpen(true)}
              onBlur={() => setTimeout(() => setSuggOpen(false), 150)}
            />
            {suggOpen && suggestions.length > 0 && (
              <div className="inv-sugg">
                <div className="inv-sugg-title">Sugerencias</div>
                {suggestions.map(p => (
                  <button
                    key={p.id}
                    className="inv-sugg-item"
                    onMouseDown={(e) => { e.preventDefault(); setSearch(productName(p)); setSuggOpen(false) }}
                  >
                    <span className="material-symbols-outlined">medication</span>
                    <span className="inv-sugg-info">
                      <span className="inv-sugg-name"><HL text={productName(p)} query={search} /></span>
                      <span className="inv-sugg-meta">{p.codigo ? `${p.codigo} · ` : ''}{p.laboratorio || p.presentacion}</span>
                    </span>
                    <b>{p.stock} disp.</b>
                  </button>
                ))}
              </div>
            )}
          </div>
          <select value={filterInvima} onChange={(e) => setFilterInvima(e.target.value)} className="table-section-btn"
            style={{ paddingRight: 32, appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23c2185b' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', cursor: 'pointer' }}>
            <option value="">Invima</option>
            {INVIMA_ESTADOS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="table-section-btn"
            style={{ paddingRight: 32, appearance: 'none', backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23c2185b' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', cursor: 'pointer' }}>
            <option value="">Estados</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      {showCorrection && (
        <div className="inv-correction">
          <span className="material-symbols-outlined">lightbulb</span>
          <span>Quizás quisiste decir</span>
          <button
            className="inv-correction-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setSearch(productName(suggestions[0]))}
          >
            <strong>{productName(suggestions[0])}</strong>
          </button>
          <span className="inv-correction-hint">(clic para filtrar)</span>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th onClick={() => sort('codigo')}>Código</th>
              <th onClick={() => sort('nombre')}>Nombre</th>
              <th onClick={() => sort('invimaEstado')}>Invima</th>
              <th onClick={() => sort('laboratorio')}>Laboratorio</th>
              <th>Ubicación</th>
              <th onClick={() => sort('stock')} style={{ textAlign: 'right' }}>Stock</th>
              <th onClick={() => sort('precio')} style={{ textAlign: 'right' }}>Precio</th>
              <th onClick={() => sort('vencimiento')}>Vencimiento</th>
              <th>Estado</th>
              <th style={{ textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const status = getStatus(p)
              return (
                <tr key={p.id}>
                  <td style={{ position: 'relative' }}>
                    <div className="stock-indicator" style={{ background: STATUS_COLORS[status] || '#E3D8C1' }} />
                    <span className="barcode-text">{p.codigo || '—'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong><HL text={productName(p)} query={search} /></strong>
                        {p.internacional && <span className="intl-badge">Intl.</span>}
                      </span>
                      {p.ubicacion && <small style={{ color: '#8C8474', marginTop: 2 }}>{p.ubicacion}</small>}
                    </div>
                  </td>
                  <td>
                    <span className={`invima-badge invima-${p.invimaEstado || 'vigente'}`}>
                      <span className="invima-dot" />
                      {invimaLabel(p.invimaEstado)}
                    </span>
                  </td>
                  <td style={{ color: '#6E6759' }}>{p.laboratorio || '—'}</td>
                  <td>
                    {p.muebleNombre
                      ? <span className={`ubicacion-badge ubicacion-badge-${p.muebleTipo}`}>
                          <span className="material-symbols-outlined">
                            {p.muebleTipo === 'bodega' ? 'warehouse' : p.muebleTipo === 'vitrina' ? 'storefront' : 'shelves'}
                          </span>
                          {p.muebleNombre}{p.seccion ? ` · ${seccionLabel(p.muebleTipo, p.muebleSecciones, p.seccion)}` : ''}
                        </span>
                      : <span style={{ color: '#CFC7B5', fontSize: 12 }}>—</span>
                    }
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: 15, color: status === 'out' ? '#dc2626' : status === 'low' ? '#d97706' : '#151515' }}>
                      {p.stock}
                    </strong>
                    <small style={{ color: '#8C8474' }}> {p.unidad || ''}</small>
                    {p.lotesCount > 0 && (
                      <span className="lote-count-badge">{p.lotesCount} lote{p.lotesCount > 1 ? 's' : ''}</span>
                    )}
                    <br />
                    <small style={{ color: '#CFC7B5' }}>mín: {p.stockMin || 5}</small>
                  </td>
                  <td style={{ textAlign: 'right' }}>{fmtPrice(p.precio)}</td>
                  <td style={p.vencimiento && status === 'expired' ? { color: '#dc2626', fontWeight: 700 } : {}}>
                    {fmtDate(p.vencimiento)}
                  </td>
                  <td><Badge status={status} /></td>
                  <td>
                    <div className="td-actions" style={{ justifyContent: 'center' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => onEdit(p)} title="Editar"><Edit3 size={14} /></button>
                      {p.lotesCount > 0
                        ? <button className="btn btn-success btn-sm" onClick={() => onLotes(p)} title="Lotes"><Layers size={14} /></button>
                        : <button className="btn btn-success btn-sm" onClick={() => onStock(p)} title="Stock"><PackagePlus size={14} /></button>
                      }
                      <button className="btn btn-danger btn-sm" onClick={() => onDelete(p)} title="Eliminar"><X size={14} /></button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="empty">
            <div className="icon"><Package size={36} /></div>
            <p>{search || filterInvima || filterStatus ? 'Sin resultados para esta búsqueda.' : 'No hay productos. Agrega uno o importa desde Excel.'}</p>
          </div>
        )}
      </div>

      <div className="table-footer">
        <p className="table-footer-info">
          Mostrando {filtered.length} de {products.length} producto{products.length !== 1 ? 's' : ''}
        </p>
      </div>
    </div>
  )
}
