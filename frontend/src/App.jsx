import { useState, useEffect } from 'react'
import { useAuth } from './contexts/AuthContext'
import LoginPage from './components/Auth/LoginPage'
import Sidebar, { PAGE_TITLE } from './components/Layout/Sidebar'
import ProductList from './components/Products/ProductList'
import ProductForm from './components/Products/ProductForm'
import StockAdjuster from './components/Products/StockAdjuster'
import LoteManager from './components/Products/LoteManager'
import MueblesManager from './components/Muebles/MueblesManager'
import AlertBar from './components/Common/AlertBar'
import { ExportButtons } from './components/ImportExport/ExportButtons'
import Dashboard from './pages/Dashboard'
import Vencimientos from './pages/Vencimientos'
import Reabastecimiento from './pages/Reabastecimiento'
import Movimientos from './pages/Movimientos'
import Proveedores from './pages/Proveedores'
import ImportarExcel from './pages/ImportarExcel'
import Contabilidad from './pages/Contabilidad'
import PuntoVenta from './pages/PuntoVenta'
import { useProducts } from './hooks/useProducts'
import { useMuebles } from './hooks/useMuebles'
import { useProveedores } from './hooks/useProveedores'
import { showGlobalToast } from './components/Common/Toast'
import { getStatus } from './utils/status'
import { seccionLabel } from './utils/muebles'
import { api } from './api/client'

export default function App() {
  const { user, logout, loading: authLoading } = useAuth()
  const { products, stats, load, create, update, remove, adjustStock } = useProducts()
  const { muebles, create: createMueble, remove: deleteMueble, load: loadMuebles } = useMuebles()
  const { proveedores, create: createProv, update: updateProv, remove: deleteProv, load: loadProveedores } = useProveedores()

  const [page,        setPage]        = useState('dashboard')
  const [formOpen,    setFormOpen]    = useState(false)
  const [stockOpen,   setStockOpen]   = useState(false)
  const [lotesOpen,   setLotesOpen]   = useState(false)
  const [target,      setTarget]      = useState(null)
  const [movResumen,  setMovResumen]  = useState([])
  const [muebleFocus, setMuebleFocus] = useState(null)
  const [view3D,      setView3D]      = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const navigate = (p) => { setPage(p); setMuebleFocus(null); setSidebarOpen(false) }

  const goToProduct = (producto) => {
    const mueble = muebles.find((m) => m.id === producto?.muebleId)
    if (!mueble) {
      showGlobalToast('Este producto no tiene ubicación asignada', 'error')
      return
    }
    const url = mueble.tipo === 'bodega'
      ? 'http://localhost:5175/?bodega=1'
      : `http://localhost:5175/?unit=${encodeURIComponent(mueble.nombre)}&slot=${encodeURIComponent(seccionLabel(mueble.tipo, mueble.secciones, producto.seccion))}`
    setView3D({ url, nombre: producto.nombre })
  }

  // Recarga los datos cuando el usuario inicia sesión: los hooks se montan
  // antes del login (sin token) y sus peticiones iniciales fallan con 401.
  useEffect(() => {
    if (!user) return
    load().catch(() => {})
    loadMuebles().catch(() => {})
    loadProveedores().catch(() => {})
    api.getMovResumen().then(setMovResumen).catch(() => {})
  }, [user, load, loadMuebles, loadProveedores])

  useEffect(() => {
    if (!view3D) return
    const onKey = (e) => { if (e.key === 'Escape') setView3D(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view3D])

  if (authLoading) return (
    <div style={{ height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#151515,#0B2E2B)' }}>
      <div style={{ textAlign:'center', color:'white' }}>
        <span className="material-symbols-outlined spin" style={{ fontSize:40, color:'#00C2B5' }}>progress_activity</span>
        <p style={{ marginTop:12, fontSize:14, opacity:.7 }}>Iniciando SuperFarma...</p>
      </div>
    </div>
  )
  if (!user) return <LoginPage />

  const openEdit  = (p) => { setTarget(p); setFormOpen(true) }
  const openStock = (p) => { setTarget(p); setStockOpen(true) }
  const openLotes = (p) => { setTarget(p); setLotesOpen(true) }
  const openNew   = ()  => { setTarget(null); setFormOpen(true) }

  const handleSave = async (data) => {
    try {
      if (target) { await update(target.id, data) } else { await create(data) }
      setFormOpen(false)
      showGlobalToast(target ? 'Producto actualizado' : 'Producto creado', 'success')
    } catch (e) { showGlobalToast(e.message || 'Error al guardar', 'error') }
  }

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar "${p.nombre}"?`)) return
    try { await remove(p.id); showGlobalToast('Producto eliminado', 'success') }
    catch { showGlobalToast('Error al eliminar', 'error') }
  }

  const handleAdjust = async (id, qty, motivo) => {
    try {
      await adjustStock(id, qty, motivo)
      showGlobalToast(`Stock ajustado (${qty > 0 ? '+' : ''}${qty})`, 'success')
      api.getMovResumen().then(setMovResumen).catch(() => {})
    } catch (e) { showGlobalToast(e.message || 'Error al ajustar', 'error') }
  }

  const handleRegisterSale = async (items) => {
    for (const it of items) {
      await api.adjustStock(it.productId, { cantidad: -it.qty, motivo: 'venta' })
    }
    await load()
    api.getMovResumen().then(setMovResumen).catch(() => {})
  }

  const handleImport = async (productos, opciones = {}) => {
    const { actualizarExistentes = true } = opciones
    let creados = 0, actualizados = 0
    const errores = []
    const norm = (s) => String(s ?? '').toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
    const vistos = new Set()

    for (const p of productos) {
      const key = p.codigo ? `c:${String(p.codigo).trim()}` : `n:${norm(p.nombre)}`
      if (vistos.has(key)) {
        errores.push(`${p.nombre}: repetido en el archivo`)
        continue
      }
      vistos.add(key)

      const match = products.find((x) => {
        if (p.codigo && x.codigo) return String(x.codigo) === String(p.codigo)
        return norm(x.nombre) === norm(p.nombre)
      })

      try {
        if (match && actualizarExistentes) {
          await api.updateProduct(match.id, p)
          actualizados++
        } else if (match) {
          errores.push(`${p.nombre}: ya existe en el inventario`)
        } else {
          await api.createProduct(p)
          creados++
        }
      } catch (e) {
        errores.push(`${p.nombre}: ${e.message || 'no se pudo guardar'}`)
      }
    }
    await load()
    return { creados, actualizados, errores: errores.length, detalle: errores }
  }

  const alerts = products.filter(p => ['low','out','expired'].includes(getStatus(p)))

  return (
    <div className="app-shell">
      <Sidebar activePage={page} onNavigate={navigate} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div
        className={`sidebar-backdrop${sidebarOpen ? ' show' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <div className="main-area">
        {/* Topbar */}
        <header className="topbar">
          <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="topbar-title">{PAGE_TITLE[page] || 'SuperFarma'}</div>
          <div className="topbar-actions">
            {page === 'inventory' && (
              <>
                <ExportButtons products={products} />
                <button className="btn btn-primary topbar-new-btn" onClick={openNew}>
                  <span className="material-symbols-outlined">add</span>
                  Nuevo
                </button>
              </>
            )}
            {page === 'dashboard' && (
              <button className="btn btn-light" onClick={load}>
                <span className="material-symbols-outlined">refresh</span>
                Actualizar
              </button>
            )}
            <div className="topbar-divider" />
            <div className="topbar-user-chip">
              <div className="topbar-avatar">
                {(user?.nombre?.[0] || user?.username?.[0] || 'U').toUpperCase()}
              </div>
              <div style={{ display:'flex', flexDirection:'column', lineHeight:1.2 }}>
                <span style={{ fontSize:13, fontWeight:700, color:'#151515' }}>{user?.nombre || user?.username}</span>
                <span style={{ fontSize:11, color:'#8C8474' }}>{user?.rol || 'usuario'}</span>
              </div>
            </div>
            <button className="btn btn-light btn-sm topbar-logout-btn" onClick={logout}>Salir</button>
          </div>
        </header>

        <main className="main-content">
          {page === 'venta' && (
            <PuntoVenta products={products} onRegisterSale={handleRegisterSale} onGoToProduct={goToProduct} />
          )}

          {page === 'dashboard' && (
            <Dashboard products={products} stats={stats} movResumen={movResumen} />
          )}

          {page === 'inventory' && (
            <>
              {alerts.length > 0 && <AlertBar products={products} />}
              <ProductList
                products={products}
                onEdit={openEdit}
                onStock={openStock}
                onLotes={openLotes}
                onDelete={handleDelete}
              />
            </>
          )}

          {page === 'vencimientos'     && <Vencimientos products={products} />}
          {page === 'reabastecimiento' && <Reabastecimiento products={products} />}
          {page === 'movimientos'      && <Movimientos />}
          {page === 'contabilidad'    && <Contabilidad />}
          {page === 'muebles'          && (
            <MueblesManager muebles={muebles} onCreate={createMueble} onDelete={deleteMueble} onRefresh={loadMuebles} focus={muebleFocus} />
          )}
          {page === 'proveedores' && (
            <Proveedores proveedores={proveedores} onCreate={createProv} onUpdate={updateProv} onDelete={deleteProv} />
          )}
          {page === 'importar' && <ImportarExcel onImport={handleImport} muebles={muebles} products={products} />}
        </main>
      </div>

      {/* Modales globales */}
      <ProductForm open={formOpen} onClose={() => setFormOpen(false)} onSave={handleSave} product={target} muebles={muebles} proveedores={proveedores} />
      <StockAdjuster open={stockOpen} onClose={() => setStockOpen(false)} product={target} onAdjust={handleAdjust} />
      <LoteManager open={lotesOpen} onClose={() => setLotesOpen(false)} product={target} onStockChange={load} />

      {page === 'inventory' && (
        <button className="fab" onClick={openNew}>
          <span className="material-symbols-outlined">add</span>
          Nuevo producto
        </button>
      )}

      {/* Vista 3D del local (modelo superfarma-3d) */}
      {view3D && (
        <div className="view3d-overlay">
          <iframe
            key={view3D.url}
            src={view3D.url}
            title="SuperFarma 3D"
            className="view3d-frame"
            allowFullScreen
          />
          <button
            type="button"
            className="view3d-ok"
            onClick={() => setView3D(null)}
            aria-label="Cerrar vista 3D y volver a la venta"
          >
            OK
          </button>
        </div>
      )}
    </div>
  )
}
