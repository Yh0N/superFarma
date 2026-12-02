import { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('sf_token')
    if (!token) { setLoading(false); return }
    api.me()
      .then(setUser)
      .catch(() => localStorage.removeItem('sf_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (username, password) => {
    const { token, user } = await api.login({ username, password })
    localStorage.setItem('sf_token', token)
    setUser(user)
  }

  const register = async (data) => {
    const { token, user } = await api.register(data)
    localStorage.setItem('sf_token', token)
    setUser(user)
  }

  const logout = () => {
    localStorage.removeItem('sf_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
