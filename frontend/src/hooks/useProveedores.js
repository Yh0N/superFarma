import { useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

export function useProveedores() {
  const [proveedores, setProveedores] = useState([])

  const load = useCallback(async () => {
    const data = await api.getProveedores()
    setProveedores(data)
  }, [])

  useEffect(() => { load() }, [load])

  const create = async (body) => {
    const p = await api.createProveedor(body)
    setProveedores((prev) => [...prev, p])
    return p
  }

  const update = async (id, body) => {
    const p = await api.updateProveedor(id, body)
    setProveedores((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)))
    return p
  }

  const remove = async (id) => {
    await api.deleteProveedor(id)
    setProveedores((prev) => prev.filter((x) => x.id !== id))
  }

  return { proveedores, load, create, update, remove }
}
