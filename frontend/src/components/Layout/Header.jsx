import { useAuth } from '../../contexts/AuthContext'

export default function Header({ onAdd, onImport, onTemplateDownload, exportButtons, onCamera }) {
  const { user, logout } = useAuth()
  const initials = (user?.nombre || user?.username || 'U').slice(0, 2).toUpperCase()

  return (
    <header className="topbar">
      {/* Global search */}
      <div style={{ flex: 1, maxWidth: 340, position: 'relative' }}>
        <span className="material-symbols-outlined" style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          fontSize: 18, color: '#8C8474', pointerEvents: 'none',
        }}>search</span>
        <input
          type="text"
          placeholder="Buscar medicamento, código..."
          style={{
            width: '100%', padding: '10px 14px 10px 40px',
            border: '1.5px solid #DCD2BC', borderRadius: 12,
            fontFamily: 'inherit', fontSize: 13,
            background: '#F8F3E7', outline: 'none', color: '#151515',
          }}
          onFocus={e => { e.target.style.borderColor = '#00837B'; e.target.style.boxShadow = '0 0 0 3px rgba(0,167,156,.08)' }}
          onBlur={e  => { e.target.style.borderColor = '#DCD2BC'; e.target.style.boxShadow = 'none' }}
        />
      </div>

      {/* Nav tabs */}
      <nav className="topbar-nav">
        <button className="topbar-nav-link topbar-nav-link-active">Dashboard</button>
        <button className="topbar-nav-link">Help Center</button>
      </nav>

      <div className="topbar-actions">
        <button className="btn btn-primary topbar-btn" onClick={onAdd}>
          <span className="material-symbols-outlined" style={{ fontSize: 17 }}>add</span>
          Agregar
        </button>

        {onCamera && (
          <button className="btn btn-light topbar-btn" onClick={onCamera}>
            <span className="material-symbols-outlined" style={{ fontSize: 17 }}>photo_camera</span>
            Cámara
          </button>
        )}

        <div className="dropdown">
          <button className="btn btn-outline topbar-btn">
            <span className="material-symbols-outlined" style={{ fontSize: 17 }}>upload</span>
            Importar ▾
          </button>
          <div className="dropdown-menu">
            <button onClick={onImport}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>folder_open</span>
              Desde Excel / CSV
            </button>
            <hr />
            <button onClick={onTemplateDownload}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>download</span>
              Descargar plantilla
            </button>
          </div>
        </div>

        {exportButtons}

        <div className="topbar-divider" />

        <button className="topbar-icon-btn">
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>notifications</span>
          <span className="notif-dot" />
        </button>

        <div className="topbar-user">
          <div className="topbar-user-text">
            <p className="user-name">{user?.nombre || user?.username}</p>
            <p className="user-role">{user?.rol || 'user'}</p>
          </div>
          <div className="user-avatar">{initials}</div>
        </div>

        <button className="btn btn-light btn-sm" onClick={logout} style={{ marginLeft: 4 }}>
          Salir
        </button>
      </div>
    </header>
  )
}
