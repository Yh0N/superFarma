import { useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

export function useMuebles() {
  const [muebles, setMuebles] = useState([])

  const load = useCallback(async () => {
    const data = await api.getMuebles()
    setMuebles(data)
  }, [])

  useEffect(() => { load() }, [load])

  const create = async (body) => {
    const m = await api.createMueble(body)
    setMuebles((prev) => [...prev, m])
    return m
  }

  const update = async (id, body) => {
    const m = await api.updateMueble(id, body)
    setMuebles((prev) => prev.map((x) => (x.id === id ? { ...x, ...m } : x)))
    return m
  }

  const remove = async (id) => {
    await api.deleteMueble(id)
    setMuebles((prev) => prev.filter((x) => x.id !== id))
  }

  const estantes = muebles.filter((m) => m.tipo === 'estante')
  const abiertos = muebles.filter((m) => m.tipo === 'abierto')
  const vitrinas  = muebles.filter((m) => m.tipo === 'vitrina')

  return { muebles, estantes, abiertos, vitrinas, load, create, update, remove }
}
