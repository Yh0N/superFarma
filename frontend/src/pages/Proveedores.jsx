import { useState } from 'react'
import Modal from '../components/Common/Modal'
import { showGlobalToast } from '../components/Common/Toast'
import './Pages.css'

const EMPTY = { nombre: '', nit: '', telefono: '', email: '', direccion: '', contacto: '', notas: '' }

export default function Proveedores({ proveedores, onCreate, onUpdate, onDelete }) {
  const [formOpen, setFormOpen] = useState(false)
  const [target,   setTarget]   = useState(null)
  const [form,     setForm]     = useState(EMPTY)
  const [busy,     setBusy]     = useState(false)
  const [search,   setSearch]   = useState('')

  const openNew  = ()  => { setTarget(null); setForm(EMPTY); setFormOpen(true) }
  const openEdit = (p) => { setTarget(p); setForm({ ...EMPTY, ...p }); setFormOpen(true) }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      if (target) { await onUpdate(target.id, form); showGlobalToast('Proveedor actualizado', 'success') }
      else        { await onCreate(form);             showGlobalToast('Proveedor creado',     'success') }
      setFormOpen(false)
    } catch (err) {
      showGlobalToast(err.message, 'error')
    } finally { setBusy(false) }
  }

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar "${p.nombre}"? Los productos no serán eliminados.`)) return
    try {
      await onDelete(p.id)
      showGlobalToast('Proveedor eliminado', 'success')
    } catch (err) { showGlobalToast(err.message, 'error') }
  }

  const filtered = proveedores.filter(p =>
    !search || p.nombre.toLowerCase().includes(search.toLowerCase()) ||
    (p.nit || '').includes(search) || (p.contacto || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="page-section page-proveedores">
      <div className="page-section-header">
        <div>
          <h2 className="page-section-title">Proveedores</h2>
          <span className="page-section-sub">{proveedores.length} proveedor{proveedores.length !== 1 ? 'es' : ''} registrado{proveedores.length !== 1 ? 's' : ''}</span>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-outlined">add</span>
          Nuevo proveedor
        </button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          className="page-search"
          placeholder="Buscar por nombre, NIT o contacto..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0
        ? <div className="page-empty">
            <span className="material-symbols-outlined" style={{ fontSize:40, color:'#4DD3C8' }}>business</span>
            <p>{search ? 'Sin resultados.' : 'No hay proveedores. Agrega el primero.'}</p>
          </div>
        : (
          <div className="prov-grid">
            {filtered.map(p => (
              <div key={p.id} className="prov-card">
                <div className="prov-card-header">
                  <div className="prov-avatar">{p.nombre.slice(0,2).toUpperCase()}</div>
                  <div className="prov-card-info">
                    <span className="prov-nombre">{p.nombre}</span>
                    {p.nit && <span className="prov-nit">NIT: {p.nit}</span>}
                  </div>
                  <div style={{ display:'flex', gap:6, marginLeft:'auto' }}>
                    <button className="mueble-icon-btn" onClick={() => openEdit(p)}>
                      <span className="material-symbols-outlined" style={{ fontSize:16 }}>edit</span>
                    </button>
                    <button className="mueble-icon-btn mueble-icon-btn-danger" onClick={() => handleDelete(p)}>
                      <span className="material-symbols-outlined" style={{ fontSize:16 }}>delete</span>
                    </button>
                  </div>
                </div>
                <div className="prov-card-body">
                  {p.telefono && (
                    <div className="prov-detail">
                      <span className="material-symbols-outlined">phone</span>
                      {p.telefono}
                    </div>
                  )}
                  {p.email && (
                    <div className="prov-detail">
                      <span className="material-symbols-outlined">email</span>
                      {p.email}
                    </div>
                  )}
                  {p.contacto && (
                    <div className="prov-detail">
                      <span className="material-symbols-outlined">person</span>
                      {p.contacto}
                    </div>
                  )}
                  {p.direccion && (
                    <div className="prov-detail">
                      <span className="material-symbols-outlined">location_on</span>
                      {p.direccion}
                    </div>
                  )}
                </div>
                <div className="prov-card-footer">
                  <span className="prov-prods-count">
                    <span className="material-symbols-outlined">inventory_2</span>
                    {p.productosCount || 0} producto{(p.productosCount || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )
      }

      <Modal open={formOpen} onClose={() => setFormOpen(false)}>
        <h2 className="modal-h2">
          <span className="material-symbols-outlined">business</span>
          {target ? 'Editar proveedor' : 'Nuevo proveedor'}
        </h2>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Nombre *</label>
              <input type="text" value={form.nombre} onChange={set('nombre')} required />
            </div>
            <div className="form-group">
              <label>NIT</label>
              <input type="text" placeholder="900.123.456-7" value={form.nit} onChange={set('nit')} />
            </div>
            <div className="form-group">
              <label>Teléfono</label>
              <input type="tel" placeholder="601 234 5678" value={form.telefono} onChange={set('telefono')} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" placeholder="ventas@proveedor.com" value={form.email} onChange={set('email')} />
            </div>
            <div className="form-group">
              <label>Persona de contacto</label>
              <input type="text" placeholder="Juan García" value={form.contacto} onChange={set('contacto')} />
            </div>
            <div className="form-group">
              <label>Dirección</label>
              <input type="text" value={form.direccion} onChange={set('direccion')} />
            </div>
            <div className="form-group full">
              <label>Notas</label>
              <textarea placeholder="Términos, descuentos, notas de la relación comercial..." value={form.notas} onChange={set('notas')} />
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-light" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Guardando...' : target ? 'Actualizar' : 'Crear proveedor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
