import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import './Auth.css'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [mode,  setMode]  = useState('login')
  const [form,  setForm]  = useState({ username: '', nombre: '', password: '' })
  const [error, setError] = useState('')
  const [busy,  setBusy]  = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(form.username, form.password)
      } else {
        await register(form)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon">
            <span className="material-symbols-outlined" style={{ fontSize: 26 }}>local_pharmacy</span>
          </div>
          <div>
            <div className="login-brand-name">SuperFarma</div>
            <div className="login-brand-sub">Pharma Management</div>
          </div>
        </div>

        <h2 className="login-title">{mode === 'login' ? 'Bienvenido de nuevo' : 'Crear cuenta'}</h2>
        <p className="login-subtitle">
          {mode === 'login' ? 'Ingresa tus credenciales para continuar' : 'Completa los datos para registrarte'}
        </p>

        <form className="login-form" onSubmit={submit}>
          {error && <div className="login-error">{error}</div>}

          {mode === 'register' && (
            <div className="form-group">
              <label>Nombre completo</label>
              <input type="text" placeholder="Tu nombre" value={form.nombre} onChange={set('nombre')} required />
            </div>
          )}

          <div className="form-group">
            <label>Usuario</label>
            <input type="text" placeholder="admin" value={form.username} onChange={set('username')} required autoFocus />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }} disabled={busy}>
            {busy ? 'Cargando...' : mode === 'login' ? 'Iniciar sesión' : 'Registrarse'}
          </button>
        </form>

        <div className="login-footer">
          {mode === 'login' ? (
            <>¿No tienes cuenta? <button onClick={() => setMode('register')}>Registrarse</button></>
          ) : (
            <>¿Ya tienes cuenta? <button onClick={() => setMode('login')}>Iniciar sesión</button></>
          )}
        </div>
      </div>
    </div>
  )
}
