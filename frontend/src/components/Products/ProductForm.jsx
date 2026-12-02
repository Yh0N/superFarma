import { useState, useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import Modal from '../Common/Modal'
import { INVIMA_ESTADOS, PRESENTACIONES } from '../../utils/constants'
import { MUEBLE_TIPOS, getSecciones, getSlots } from '../../utils/muebles'
import '../Muebles/Muebles.css'
import './Products.css'

const EMPTY = {
  codigo: '', nombre: '', laboratorio: '',
  stock: 0, stockMin: 5, precio: 0, precioCosto: 0, vencimiento: '',
  unidad: 'Unidad', ubicacion: '', descripcion: '',
  muebleId: '', seccion: null, proveedorId: '',
  invimaEstado: 'vigente', registroInvima: '', registroSanitario: '',
  lote: '', presentacion: '', concentracion: '',
  fechaIngreso: '', numeroFactura: '', internacional: false,
}

const UNIDADES = ['Unidad','Caja','Frasco','Blíster','Ampolla','Tubo','Sobre','Tableta']

const MENU_MAX_H = 260

function NiceSelect({ value, onChange, options, placeholder = 'Seleccionar', icon }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const btnRef = useRef(null)
  const menuRef = useRef(null)

  const place = () => {
    const r = btnRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - r.bottom
    const openUp = spaceBelow < MENU_MAX_H + 12 && r.top > MENU_MAX_H + 12
    setPos({
      left: r.left,
      width: r.width,
      up: openUp,
      ...(openUp
        ? { bottom: window.innerHeight - r.top + 6 }
        : { top: r.bottom + 6 }),
    })
  }

  const openMenu = () => { place(); setOpen(true) }

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => {
      if (btnRef.current && btnRef.current.contains(e.target)) return
      if (menuRef.current && menuRef.current.contains(e.target)) return
      setOpen(false)
    }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    const onRepos = () => { if (btnRef.current) place() }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onRepos)
    window.addEventListener('scroll', onRepos, true)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onRepos)
      window.removeEventListener('scroll', onRepos, true)
    }
  }, [open])

  const sel = options.find((o) => String(o.value) === String(value))

  return (
    <div className="pf-select" ref={btnRef}>
      <button
        type="button"
        className={`pf-select-btn${open ? ' open' : ''}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
      >
        {icon && <span className="pf-select-ico material-symbols-outlined">{icon}</span>}
        <span className={`pf-select-value${sel ? '' : ' ph'}`}>{sel ? sel.label : placeholder}</span>
        <span className="pf-select-arrow material-symbols-outlined">expand_more</span>
      </button>
      {open && pos && createPortal(
        <div
          className={`pf-select-menu pf-select-menu-fixed${pos.up ? ' pf-select-menu-up' : ''}`}
          ref={menuRef}
          style={{ left: pos.left, width: pos.width, ...(pos.up ? { bottom: pos.bottom } : { top: pos.top }) }}
        >
          {options.map((o) => (
            o.options ? (
              <div key={o.label} className="pf-select-group">
                <div className="pf-select-group-label">{o.label}</div>
                {o.options.map((g) => (
                  <button
                    key={String(g.value)}
                    type="button"
                    className={`pf-select-opt${String(g.value) === String(value) ? ' active' : ''}`}
                    onClick={() => { onChange(g.value); setOpen(false) }}
                  >
                    <span>{g.label}</span>
                    {String(g.value) === String(value) && (
                      <span className="pf-select-check material-symbols-outlined">check</span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <button
                key={String(o.value)}
                type="button"
                className={`pf-select-opt${String(o.value) === String(value) ? ' active' : ''}`}
                onClick={() => { onChange(o.value); setOpen(false) }}
              >
                <span>{o.label}</span>
                {String(o.value) === String(value) && (
                  <span className="pf-select-check material-symbols-outlined">check</span>
                )}
              </button>
            )
          ))}
        </div>,
        document.body
      )}
    </div>
  )
}

export default function ProductForm({ open, onClose, onSave, product, muebles = [], proveedores = [] }) {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [locError, setLocError] = useState('')

  useEffect(() => {
    setForm(product
      ? { ...EMPTY, ...product, vencimiento: product.vencimiento || '', fechaIngreso: product.fechaIngreso || '', muebleId: product.muebleId || '', seccion: product.seccion || null, proveedorId: product.proveedorId || '', precioCosto: product.precioCosto || 0, internacional: !!product.internacional }
      : EMPTY
    )
  }, [product, open])

  const set  = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setN = (k) => (e) => setForm((f) => ({ ...f, [k]: Number(e.target.value) }))
  const setV = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const selectedMueble = muebles.find((m) => m.id === form.muebleId)
  const maxSecciones   = selectedMueble ? getSecciones(selectedMueble) : 0
  const slotOptions    = selectedMueble
    ? getSlots(selectedMueble.tipo, maxSecciones)
      .map((label, i) => ({ label, seccion: i + 1 }))
      .reverse()
    : []

  const muebleGroups = Object.keys(MUEBLE_TIPOS)
    .map((tipo) => ({
      label: MUEBLE_TIPOS[tipo].label,
      options: muebles.filter((m) => m.tipo === tipo).map((m) => ({ value: m.id, label: m.nombre })),
    }))
    .filter((g) => g.options.length > 0)

  const margen = useMemo(() => {
    const c = Number(form.precioCosto) || 0
    const v = Number(form.precio) || 0
    if (c > 0 && v > 0) return ((v - c) / v) * 100
    return null
  }, [form.precioCosto, form.precio])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.muebleId) {
      setLocError('Selecciona la ubicación (estante o vitrina)')
      return
    }
    if (maxSecciones > 0 && !form.seccion) {
      setLocError('Selecciona el nivel o fila de la ubicación')
      return
    }
    setLocError('')
    setBusy(true)
    try { await onSave(form) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg">
      <div className="pf-header">
        <div>
          <h2 className="pf-title">{product ? 'Editar Producto' : 'Agregar Nuevo Producto'}</h2>
          <p className="pf-sub">Complete el formulario para {product ? 'actualizar el artículo' : 'registrar un nuevo artículo en'} el inventario.</p>
        </div>
        <div className="pf-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="product-form" className="btn btn-primary" disabled={busy}>
            <span className="material-symbols-outlined">save</span>
            {busy ? 'Guardando...' : product ? 'Actualizar' : 'Guardar Producto'}
          </button>
        </div>
      </div>

      <form id="product-form" className="pf-form" onSubmit={submit}>
        {/* ── Columna principal ── */}
        <div className="pf-col">

          {/* Información General */}
          <section className="pf-card pf-accent-b0004a">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-b0004a"><span className="material-symbols-outlined">info</span></div>
              <h3 className="pf-card-title">Información General</h3>
            </div>
            <div className="pf-grid-2 pf-grid-3">
              <div className="pf-field pf-span-2">
                <label htmlFor="pf-nombre">Nombre del Producto *</label>
                <input id="pf-nombre" type="text" placeholder="Ej. Paracetamol 500mg" value={form.nombre} onChange={set('nombre')} required />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-codigo">Código de Barras / SKU</label>
                <div className="pf-input-wrap">
                  <span className="material-symbols-outlined">barcode</span>
                  <input id="pf-codigo" type="text" placeholder="1234567890123" value={form.codigo} onChange={set('codigo')} />
                </div>
              </div>
              <div className="pf-field">
                <label htmlFor="pf-laboratorio">Laboratorio / Marca</label>
                <input id="pf-laboratorio" type="text" placeholder="Ej. Bayer" value={form.laboratorio} onChange={set('laboratorio')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-unidad">Unidad</label>
                <NiceSelect
                  value={form.unidad}
                  onChange={setV('unidad')}
                  options={UNIDADES.map((u) => ({ value: u, label: u }))}
                />
              </div>
              <div className="pf-field">
                <label>Internacional</label>
                <label className="pf-switch">
                  <input
                    type="checkbox"
                    checked={!!form.internacional}
                    onChange={(e) => setForm((f) => ({ ...f, internacional: e.target.checked }))}
                  />
                  <span className="pf-switch-slider" />
                  <span className="pf-switch-text">{form.internacional ? 'Sí' : 'No'}</span>
                </label>
              </div>
            </div>
          </section>

          {/* Información Regulatoria */}
          <section className="pf-card pf-accent-90003b">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-90003b"><span className="material-symbols-outlined">verified_user</span></div>
              <h3 className="pf-card-title">Información Regulatoria</h3>
            </div>
            <div className="pf-grid-2 pf-grid-3">
              <div className="pf-field">
                <label htmlFor="pf-invima">Invima</label>
                <NiceSelect
                  value={form.invimaEstado}
                  onChange={setV('invimaEstado')}
                  options={INVIMA_ESTADOS}
                  icon="verified_user"
                />
              </div>
              <div className="pf-field pf-span-2">
                <label htmlFor="pf-registroInvima">Registro Invima</label>
                <input id="pf-registroInvima" type="text" placeholder="Ej. INVIMA 2025M-0001234" value={form.registroInvima} onChange={set('registroInvima')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-registroSanitario">Registro Sanitario</label>
                <input id="pf-registroSanitario" type="text" placeholder="Número de registro" value={form.registroSanitario} onChange={set('registroSanitario')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-lote">Lote</label>
                <input id="pf-lote" type="text" placeholder="Ej. L2408A" value={form.lote} onChange={set('lote')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-presentacion">Presentación Comercial</label>
                <NiceSelect
                  value={form.presentacion}
                  onChange={setV('presentacion')}
                  options={PRESENTACIONES.map((p) => ({ value: p, label: p }))}
                  placeholder="— Seleccionar —"
                  icon="medication"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-concentracion">Concentración</label>
                <input id="pf-concentracion" type="text" placeholder="Ej. 500 mg" value={form.concentracion} onChange={set('concentracion')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-fechaIngreso">Fecha de Ingreso a la Droguería</label>
                <div className="pf-input-wrap">
                  <span className="material-symbols-outlined">calendar_month</span>
                  <input id="pf-fechaIngreso" type="date" value={form.fechaIngreso} onChange={set('fechaIngreso')} />
                </div>
              </div>
              <div className="pf-field">
                <label htmlFor="pf-factura">Número de Factura</label>
                <input id="pf-factura" type="text" placeholder="Ej. FV-0001234" value={form.numeroFactura} onChange={set('numeroFactura')} />
              </div>
            </div>
          </section>

          {/* Precio e Inventario */}
          <section className="pf-card pf-accent-e94a73">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-e94a73"><span className="material-symbols-outlined">payments</span></div>
              <h3 className="pf-card-title">Precio e Inventario</h3>
            </div>
            <div className="pf-grid-2 pf-grid-3">
              <div className="pf-field">
                <label htmlFor="pf-precioCosto">Precio Compra ($)</label>
                <input id="pf-precioCosto" type="number" min={0} step={100} placeholder="0.00" value={form.precioCosto} onChange={setN('precioCosto')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-precio">Precio de Venta ($) *</label>
                <input id="pf-precio" type="number" min={0} step={100} placeholder="0.00" value={form.precio} onChange={setN('precio')} className="pf-strong" required />
              </div>
              <div className="pf-field">
                <label>Margen Estimado</label>
                <div className={`pf-margen${margen == null ? '' : margen > 0 ? ' pf-margen-ok' : ' pf-margen-bad'}`}>
                  {margen == null ? '-- %' : `${margen.toFixed(1)}%`}
                </div>
              </div>
              <div className="pf-field">
                <label htmlFor="pf-stock">Stock Inicial</label>
                <input id="pf-stock" type="number" min={0} value={form.stock} onChange={setN('stock')} />
              </div>
              <div className="pf-field">
                <label htmlFor="pf-stockMin">Stock Mínimo (Alerta)</label>
                <div className="pf-input-wrap">
                  <span className="material-symbols-outlined pf-warn">warning</span>
                  <input id="pf-stockMin" type="number" min={0} value={form.stockMin} onChange={setN('stockMin')} className="pf-warn-input" />
                </div>
              </div>
              <div className="pf-field">
                <label htmlFor="pf-proveedor">Proveedor</label>
                <NiceSelect
                  value={form.proveedorId}
                  onChange={setV('proveedorId')}
                  options={[
                    { value: '', label: '— Sin proveedor —' },
                    ...proveedores.map((p) => ({ value: p.id, label: p.nombre })),
                  ]}
                  placeholder="— Sin proveedor —"
                />
              </div>
            </div>
          </section>

          {/* Ubicación Física */}
          <section className="pf-card pf-accent-d81b60">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-d81b60"><span className="material-symbols-outlined">shelves</span></div>
              <h3 className="pf-card-title">Ubicación Física</h3>
            </div>
            <div className="pf-loc-box">
              <div className="pf-grid-2 pf-grid-3">
                <div className="pf-field">
                  <label htmlFor="pf-ubicacion">Área / Zona</label>
                  <input id="pf-ubicacion" type="text" placeholder="Ej. Tienda principal, fila inferior" value={form.ubicacion} onChange={set('ubicacion')} />
                </div>
                <div className="pf-field pf-span-2">
                  <label htmlFor="pf-mueble">Estante / Vitrina <span className="pf-req">*</span></label>
                  {muebles.length === 0
                    ? <p className="mueble-picker-none">No hay estantes ni vitrinas creados. Ve a "Estantes y Vitrinas" para crearlos.</p>
                    : (
                      <NiceSelect
                        value={form.muebleId}
                        onChange={(v) => { setForm((f) => ({ ...f, muebleId: v, seccion: null })); setLocError('') }}
                        options={[{ value: '', label: '— Sin asignar —' }, ...muebleGroups]}
                        placeholder="— Sin asignar —"
                        icon="shelves"
                      />
                    )
                  }
                  {locError && <p className="pf-error">{locError}</p>}
                </div>
              </div>

              {selectedMueble && maxSecciones > 0 && (
                <div className="pf-seccion">
                  <label className="pf-seccion-label">Nivel / Fila — {selectedMueble.nombre} <span className="pf-req">*</span></label>
                  <div className={`seccion-btns seccion-btns-${maxSecciones}`}>
                    {slotOptions.map(({ label, seccion: s }) => {
                      return (
                        <button
                          key={s}
                          type="button"
                          className={`seccion-btn${form.seccion === s ? ' active' : ''}`}
                          onClick={() => { setForm((f) => ({ ...f, seccion: f.seccion === s ? null : s })); setLocError('') }}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ── Columna lateral ── */}
        <div className="pf-col">
          <section className="pf-card pf-accent-90003b">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-90003b"><span className="material-symbols-outlined">calendar_month</span></div>
              <h3 className="pf-card-title">Fechas y Estado</h3>
            </div>
            <div className="pf-grid-1">
              <div className="pf-field">
                <label htmlFor="pf-vencimiento">Fecha de Vencimiento (Lote Inicial)</label>
                <div className="pf-input-wrap">
                  <span className="material-symbols-outlined">calendar_month</span>
                  <input id="pf-vencimiento" type="date" value={form.vencimiento} onChange={set('vencimiento')} />
                </div>
              </div>
              <div className="pf-field">
                <label>Estado del Producto</label>
                <div className="pf-state-note">Los productos se guardan como <strong>Activos</strong> por defecto. Desactívalos luego desde el inventario.</div>
              </div>
            </div>
          </section>

          <section className="pf-card pf-accent-b0004a">
            <div className="pf-card-head">
              <div className="pf-card-ico pf-ico-b0004a"><span className="material-symbols-outlined">notes</span></div>
              <h3 className="pf-card-title">Descripción</h3>
            </div>
            <div className="pf-grid-1">
              <div className="pf-field">
                <label htmlFor="pf-descripcion">Notas adicionales</label>
                <textarea id="pf-descripcion" rows={4} placeholder="Descripción o notas del producto..." value={form.descripcion} onChange={set('descripcion')} />
              </div>
            </div>
          </section>
        </div>
      </form>
    </Modal>
  )
}
