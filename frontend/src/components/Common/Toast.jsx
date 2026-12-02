import { useState, useEffect } from 'react'

let _show = null

export function showGlobalToast(msg, type = 'info', duration = 2800) {
  _show?.(msg, type, duration)
}

const ICONS = { success: 'check_circle', error: 'error', info: 'info' }

export default function Toast() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    _show = (msg, type, duration) => {
      const id = Date.now()
      setToasts((t) => [...t, { id, msg, type }])
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), duration)
    }
    return () => { _show = null }
  }, [])

  return (
    <div className="toast-container">
      {toasts.map(({ id, msg, type = 'info' }) => (
        <div key={id} className={`toast toast-${type}`}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, flexShrink: 0 }}>
            {ICONS[type] || 'info'}
          </span>
          {msg}
        </div>
      ))}
    </div>
  )
}
