import { useState, useCallback, useEffect } from 'react'
import { api } from '../api/client'

export function useProducts() {
  const [products, setProducts] = useState([])
  const [stats, setStats]       = useState({ total: 0, totalStock: 0, low: 0, out: 0, expired: 0 })

  const load = useCallback(async () => {
    const { products, stats } = await api.getProducts()
    setProducts(products)
    setStats(stats)
  }, [])

  useEffect(() => { load() }, [load])

  const create = useCallback(async (data) => {
    const p = await api.createProduct(data)
    await load()
    return p
  }, [load])

  const update = useCallback(async (id, data) => {
    const p = await api.updateProduct(id, data)
    await load()
    return p
  }, [load])

  const remove = useCallback(async (id) => {
    await api.deleteProduct(id)
    await load()
  }, [load])

  const adjustStock = useCallback(async (id, cantidad, motivo) => {
    const p = await api.adjustStock(id, { cantidad, motivo })
    await load()
    return p
  }, [load])

  return { products, stats, load, create, update, remove, adjustStock }
}
