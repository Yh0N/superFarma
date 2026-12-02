import { useEffect, useMemo, useRef, useState } from 'react'
import { fmtPrice, productName } from '../utils/format'
import { searchProducts, buildSegments } from '../utils/search'
import { seccionLabel } from '../utils/muebles'
import { showGlobalToast } from '../components/Common/Toast'
import BarcodeScanner from '../components/Scanner/BarcodeScanner'
import './PuntoVenta.css'

const locLabel = (p) =>
  p.muebleNombre ? `${p.muebleNombre}${p.seccion ? ` · ${seccionLabel(p.muebleTipo, p.muebleSecciones, p.seccion)}` : ''}` : ''

const Highlight = ({ text, query }) => {
  const parts = buildSegments(text, query)
  return (
    <>
      {parts.map((s, i) => s.hit
        ? <mark key={i} className="pos-mark">{s.text}</mark>
        : <span key={i}>{s.text}</span>
      )}
    </>
  )
}

const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches

export default function PuntoVenta({ products, onRegisterSale, onGoToProduct }) {
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('__all')
  const [cart, setCart] = useState([])
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [submitted, setSubmitted] = useState('')
  const [useScanner, setUseScanner] = useState(() => !isMobileViewport())
  const [cartOpen, setCartOpen] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const onChange = (e) => {
      if (e.matches) setUseScanner(false)
      setCartOpen(false)
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    else mq.addListener(onChange)
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange)
      else mq.removeListener(onChange)
    }
  }, [])

  useEffect(() => {
    if (cart.length === 0) setCartOpen(false)
  }, [cart.length])

  useEffect(() => {
    if (!cartOpen) return
    document.body.classList.add('pos-sheet-open')
    return () => document.body.classList.remove('pos-sheet-open')
  }, [cartOpen])

  const available = useMemo(() => products.filter(p => (p.stock || 0) > 0), [products])

  const categorias = useMemo(() => {
    const map = {}
    for (const p of available) map[p.categoria] = (map[p.categoria] || 0) + 1
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [available])

  const { results, exact } = useMemo(() => searchProducts(products, query), [products, query])

  const browse = useMemo(() => {
    let list = available
    if (submitted) {
      list = searchProducts(list, submitted, 50).results
    } else {
      if (cat !== '__all') list = list.filter(p => p.categoria === cat)
      list.sort((a, b) => b.stock - a.stock)
    }
    return list.slice(0, 24)
  }, [available, cat, submitted])

  const correction = useMemo(() => {
    if (!submitted) return null
    const s = searchProducts(products, submitted, 3)
    if (s.exact || !s.results[0]) return null
    return { query: submitted, suggestion: s.results[0].nombre }
  }, [submitted, products])

  const inCart = (id) => cart.find(c => c.product.id === id)

  const addToCart = (p) => {
    setCart(prev => {
      const ex = prev.find(c => c.product.id === p.id)
      if (ex) return prev.map(c => c.product.id === p.id ? { ...c, qty: Math.min(c.qty + 1, p.stock) } : c)
      return [...prev, { product: p, qty: 1 }]
    })
  }

  const setQty = (id, qty) => {
    setCart(prev => prev.map(c => {
      if (c.product.id !== id) return c
      const v = Math.max(1, Math.min(Number(qty) || 1, c.product.stock))
      return { ...c, qty: v }
    }))
  }
  const bump = (id, d) => setCart(prev => prev.map(c => c.product.id === id ? { ...c, qty: Math.max(1, Math.min(c.qty + d, c.product.stock)) } : c))
  const removeItem = (id) => setCart(prev => prev.filter(c => c.product.id !== id))

  const total = cart.reduce((s, c) => s + c.qty * Number(c.product.precio || 0), 0)
  const cantItems = cart.reduce((s, c) => s + c.qty, 0)

  const pickSuggestion = (p) => {
    addToCart(p)
    setQuery('')
    setOpen(false)
    inputRef.current?.focus()
  }

  const onKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (query.trim()) { setSubmitted(query.trim()); setOpen(false) }
      return
    }
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => (i + 1) % results.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => (i - 1 + results.length) % results.length) }
    else if (e.key === 'Escape') setOpen(false)
  }

  const doCobrar = async () => {
    if (cart.length === 0) return
    setBusy(true)
    try {
      await onRegisterSale(cart.map(c => ({ productId: c.product.id, qty: c.qty })))
      setCart([])
      setQuery('')
      setOpen(false)
      showGlobalToast('Venta registrada correctamente', 'success')
      inputRef.current?.focus()
    } catch (e) {
      showGlobalToast(e.message || 'Error al registrar la venta', 'error')
    } finally { setBusy(false) }
  }

  const handleScanCode = (codigo) => {
    const found = products.find(p => p.codigo?.toLowerCase() === String(codigo).trim().toLowerCase())
    if (found) {
      addToCart(found)
      showGlobalToast(`${found.nombre} agregado a la venta`, 'success')
      inputRef.current?.focus()
    } else {
      showGlobalToast(`Código "${codigo}" no encontrado`, 'error')
    }
  }

  const emptyCart = cart.length === 0

  return (
    <div className={`pos-page${cart.length > 0 ? ' has-cart' : ''}`}>
      {/* ── Columna de búsqueda ── */}
      <div className="pos-left">
        <div className="pos-toolbar">
          <label className="pos-switch pos-scanner-toggle">
            <input type="checkbox" checked={useScanner} onChange={(e) => setUseScanner(e.target.checked)} />
            <span className="pos-switch-track"><span className="pos-switch-thumb" /></span>
            <span className="pos-switch-label">Escanear códigos</span>
          </label>
          <span className="pos-scanner-hint">La cámara se muestra aquí debajo y se oculta al apagar el interruptor.</span>
          {!useScanner && (
            <button
              type="button"
              className="pos-scan-open"
              onClick={() => { setCartOpen(false); setUseScanner(true) }}
              aria-label="Abrir escáner de códigos"
              title="Abrir escáner de códigos"
            >
              <span className="material-symbols-outlined">qr_code_scanner</span>
            </button>
          )}
        </div>

        {useScanner && (
          <BarcodeScanner open={useScanner} inline onScan={handleScanCode} onClose={() => setUseScanner(false)} />
        )}

        <div className="pos-search-wrap">
          <span className="material-symbols-outlined pos-search-ico">search</span>
          <input
            ref={inputRef}
            className="pos-search"
            placeholder="Busca y presiona Enter…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSubmitted(''); setOpen(true); setActive(0) }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={onKey}
            autoFocus
          />
          {query && (
            <button className="pos-search-clear" onClick={() => { setQuery(''); setOpen(true); inputRef.current?.focus() }}>
              <span className="material-symbols-outlined">close</span>
            </button>
          )}

          {open && query && results.length > 0 && (
            <div className="pos-drop">
              {exact && (
                <div className="pos-drop-exact">
                  <span className="material-symbols-outlined">qr_code_scanner</span>
                  Código exacto: <strong>{exact.codigo}</strong> — clic para agregar
                </div>
              )}
              <div className="pos-drop-title">Sugerencias</div>
              {results.map((p, i) => (
                <button
                  key={p.id}
                  className={`pos-sug${i === active ? ' active' : ''}${(p.stock || 0) <= 0 ? ' pos-sug-out' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => { e.preventDefault(); pickSuggestion(p) }}
                >
                  <span className="pos-sug-ico material-symbols-outlined">medication</span>
                    <span className="pos-sug-info">
                      <span className="pos-sug-name"><Highlight text={productName(p)} query={query} /></span>
                    <span className="pos-sug-meta">
                      {p.codigo && <><code>{p.codigo}</code> · </>}{p.laboratorio || p.categoria}
                    </span>
                    {locLabel(p) && (
                      <span
                        className="pos-sug-loc"
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); onGoToProduct?.(p) }}
                      >
                        <span className="material-symbols-outlined">pin_drop</span>
                        {locLabel(p)}
                        <span className="pos-go">Buscar</span>
                      </span>
                    )}
                  </span>
                  <span className="pos-sug-stock">
                    <b>${Number(p.precio || 0).toLocaleString()}</b>
                    <small className={(p.stock || 0) <= 0 ? 'stock-out' : (p.stock || 0) <= (p.stockMin || 0) ? 'stock-low' : ''}>
                      {(p.stock || 0) > 0 ? `${p.stock} disp.` : 'Sin stock'}
                    </small>
                  </span>
                  <span className="pos-sug-add material-symbols-outlined">add_circle</span>
                </button>
              ))}
              {results.length === 0 && (
                <div className="pos-drop-none">Sin resultados. Crea el producto en Inventario.</div>
              )}
            </div>
          )}
        </div>

        {/* Navegación rápida por categoría */}
        <div className="pos-cats">
          <button className={`pos-cat${cat === '__all' && !submitted ? ' active' : ''}`} onClick={() => { setCat('__all'); setSubmitted('') }}>
            Todos <span>{available.length}</span>
          </button>
          {categorias.map(([c, n]) => (
            <button key={c} className={`pos-cat${cat === c && !submitted ? ' active' : ''}`} onClick={() => { setCat(c); setSubmitted('') }}>
              {c} <span>{n}</span>
            </button>
          ))}
        </div>

        {/* Resultados al explorar */}
        <div className="pos-browse">
          <p className="pos-browse-title">
            {submitted
              ? <><span>Resultados para «{submitted}»</span><button className="pos-clear-sub" onClick={() => { setSubmitted(''); setQuery('') }} title="Limpiar búsqueda"><span className="material-symbols-outlined">close</span></button></>
              : cat === '__all' ? 'Productos disponibles' : cat}
            <span className="pos-browse-hint">{submitted ? `${browse.length} resultado${browse.length !== 1 ? 's' : ''} · clic para agregar` : 'Clic para agregar'}</span>
          </p>

          {correction && (
            <div className="pos-correction">
              <span className="material-symbols-outlined">lightbulb</span>
              <span>Quizás quisiste decir</span>
              <button
                className="pos-correction-btn"
                onClick={() => { setQuery(correction.suggestion); setSubmitted(correction.suggestion) }}
              >
                <strong>{correction.suggestion}</strong>
              </button>
              <span className="pos-correction-hint">(clic para buscar)</span>
            </div>
          )}

          {browse.length === 0
            ? <div className="pos-browse-empty">{submitted ? `Sin resultados para «${submitted}».` : 'No hay productos con stock en esta categoría.'}</div>
            : (
              <div className="pos-grid">
                {browse.map(p => (
                  <button key={p.id} className="pos-card" onClick={() => addToCart(p)}>
                    <span className="pos-card-ico material-symbols-outlined">medication</span>
                    <span className="pos-card-info">
                      <span className="pos-card-name">{productName(p)}</span>
                      <span className="pos-card-meta">{p.laboratorio || p.categoria}{p.codigo ? ` · ${p.codigo}` : ''}</span>
                      {locLabel(p) && (
                        <span
                          className="pos-card-loc"
                          onClick={(e) => { e.stopPropagation(); onGoToProduct?.(p) }}
                        >
                          <span className="material-symbols-outlined">pin_drop</span>
                          {locLabel(p)}
                          <span className="pos-go">Buscar</span>
                        </span>
                      )}
                    </span>
                    <span className="pos-card-side">
                      <b>${Number(p.precio || 0).toLocaleString()}</b>
                      <small className={(p.stock || 0) <= (p.stockMin || 0) ? 'stock-low' : ''}>{p.stock} disp.</small>
                    </span>
                    <span className="pos-card-add material-symbols-outlined">add_circle</span>
                  </button>
                ))}
              </div>
            )
          }
        </div>
      </div>

      {/* ── Mini carrito móvil ── */}
      {!useScanner && cart.length > 0 && (
        <div className="pos-cart-bar">
          <div className="pos-cart-bar-info">
            <span className="pos-cart-bar-count">{cantItems}</span>
            <div className="pos-cart-bar-text">
              <span className="pos-cart-bar-label">Venta actual</span>
              <span className="pos-cart-bar-total">{fmtPrice(total)}</span>
            </div>
          </div>
          <button
            type="button"
            className="pos-cart-bar-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Ver venta actual"
            aria-expanded={cartOpen}
          >
            Ver venta
            <span className="material-symbols-outlined">expand_less</span>
          </button>
        </div>
      )}
      <div
        className={`pos-cart-backdrop${cartOpen ? ' show' : ''}`}
        onClick={() => setCartOpen(false)}
      />

      {/* ── Carrito ── */}
      <aside className={`pos-cart${cartOpen ? ' open' : ''}`} aria-label="Venta actual">
        <div className="pos-cart-grip" />
        <div className="pos-cart-head">
          <span className="material-symbols-outlined">shopping_cart</span>
          <h3>Venta actual</h3>
          {!emptyCart && <span className="pos-cart-count">{cantItems}</span>}
          <button
            type="button"
            className="pos-cart-close"
            onClick={() => setCartOpen(false)}
            aria-label="Cerrar venta actual"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {emptyCart ? (
          <div className="pos-cart-empty">
            <span className="material-symbols-outlined">add_shopping_cart</span>
            <p>Busca un producto arriba y haz clic para agregarlo a la venta.</p>
          </div>
        ) : (
          <>
            <div className="pos-cart-items">
              {cart.map(c => (
                <div key={c.product.id} className="pos-item">
                  <div className="pos-item-info">
                    <span className="pos-item-name">{productName(c.product)}</span>
                    <span className="pos-item-price">${Number(c.product.precio || 0).toLocaleString()} c/u</span>
                  </div>
                  <div className="pos-item-ctrls">
                    <div className="pos-qty">
                      <button onClick={() => bump(c.product.id, -1)} disabled={c.qty <= 1}>
                        <span className="material-symbols-outlined">remove</span>
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={c.product.stock}
                        value={c.qty}
                        onChange={(e) => setQty(c.product.id, e.target.value)}
                      />
                      <button onClick={() => bump(c.product.id, 1)} disabled={c.qty >= c.product.stock}>
                        <span className="material-symbols-outlined">add</span>
                      </button>
                    </div>
                    <span className="pos-item-total">{fmtPrice(c.qty * Number(c.product.precio || 0))}</span>
                    <button className="pos-item-del" onClick={() => removeItem(c.product.id)} title="Quitar">
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pos-cart-foot">
              <div className="pos-totals">
                <div><span>Artículos</span><b>{cantItems}</b></div>
                <div className="pos-grand"><span>Total</span><b>{fmtPrice(total)}</b></div>
              </div>
              <button className="btn btn-primary pos-cobrar" onClick={doCobrar} disabled={busy || cart.length === 0}>
                <span className="material-symbols-outlined">{busy ? 'progress_activity' : 'point_of_sale'}</span>
                {busy ? 'Registrando…' : 'Cobrar venta'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
