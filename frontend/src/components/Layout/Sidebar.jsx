import { useAuth } from '../../contexts/AuthContext'

const NAV_SECTIONS = [
  {
    label: 'Principal',
    items: [
      { key: 'venta',      icon: 'point_of_sale',  label: 'Punto de Venta' },
      { key: 'dashboard',  icon: 'dashboard',        label: 'Dashboard' },
      { key: 'inventory',  icon: 'inventory_2',      label: 'Inventario' },
    ],
  },
  {
    label: 'Análisis',
    items: [
      { key: 'vencimientos',    icon: 'event_busy',        label: 'Vencimientos' },
      { key: 'reabastecimiento',icon: 'shopping_cart',     label: 'Reabastecimiento' },
      { key: 'movimientos',     icon: 'swap_vert',         label: 'Movimientos' },
      { key: 'contabilidad',    icon: 'account_balance',   label: 'Contabilidad' },
    ],
  },
  {
    label: 'Gestión',
    items: [
      { key: 'muebles',      icon: 'shelves',          label: 'Estantes y Vitrinas' },
      { key: 'proveedores',  icon: 'business',         label: 'Proveedores' },
      { key: 'importar',     icon: 'upload_file',      label: 'Importar Excel' },
    ],
  },
]

const PAGE_TITLE = {
  venta:           'Punto de Venta',
  dashboard:       'Dashboard',
  inventory:       'Inventario',
  vencimientos:    'Vencimientos',
  reabastecimiento:'Reabastecimiento',
  movimientos:     'Historial de movimientos',
  contabilidad:    'Contabilidad',
  muebles:         'Estantes y Vitrinas',
  proveedores:     'Proveedores',
  importar:        'Importar Excel',
}

export { PAGE_TITLE }

export default function Sidebar({ activePage = 'dashboard', onNavigate, open = false, onClose }) {
  const { user, logout } = useAuth()
  const initial = user?.nombre?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || 'U'

  const handleNav = (e, key) => {
    e.preventDefault()
    onNavigate?.(key)
    onClose?.()
  }

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <span className="material-symbols-outlined" style={{ fontSize: 22 }}>local_pharmacy</span>
        </div>
        <div className="sidebar-brand-text">
          <span>SuperFarma</span>
          <span>Pharma Management</span>
        </div>
        <button className="sidebar-close" onClick={onClose} aria-label="Cerrar menú">
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {NAV_SECTIONS.map(section => (
        <div key={section.label}>
          <p className="sidebar-section-label">{section.label}</p>
          <ul className="sidebar-nav">
            {section.items.map(({ key, icon, label }) => (
              <li key={key}>
                <a
                  href="#"
                  className={activePage === key ? 'active' : ''}
                  onClick={(e) => handleNav(e, key)}
                >
                  <span className="material-symbols-outlined">{icon}</span>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">{initial}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.nombre || user?.username}</div>
            <div className="sidebar-user-role">{user?.rol || 'Usuario'}</div>
          </div>
          <button
            title="Cerrar sesión"
            onClick={logout}
            style={{ background:'none', border:'none', cursor:'pointer', color:'rgba(238,227,204,.5)', padding:4, borderRadius:8, display:'flex', alignItems:'center', transition:'color .15s' }}
            onMouseEnter={e => e.currentTarget.style.color = 'rgba(238,227,204,.95)'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(238,227,204,.5)'}
          >
            <span className="material-symbols-outlined" style={{ fontSize:18 }}>logout</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
