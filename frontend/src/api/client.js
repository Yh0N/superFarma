const BASE = '/api'

const headers = () => {
  const t = localStorage.getItem('sf_token')
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }
}

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

export const api = {
  /* Auth */
  login:    (body) => req('POST', '/auth/login',    body),
  register: (body) => req('POST', '/auth/register', body),
  me:       ()     => req('GET',  '/auth/me'),

  /* Products */
  getProducts:       ()         => req('GET',    '/products'),
  getStats:          ()         => req('GET',    '/products/stats'),
  getProductByCodigo:(codigo)   => req('GET',    `/products/codigo/${encodeURIComponent(codigo)}`),
  createProduct:     (body)     => req('POST',   '/products',        body),
  updateProduct:     (id, body) => req('PUT',    `/products/${id}`,  body),
  deleteProduct:     (id)       => req('DELETE', `/products/${id}`),
  adjustStock:       (id, body) => req('POST',   `/products/${id}/stock`, body),

  /* Lotes */
  getLotes:    (productId)       => req('GET',    `/products/${productId}/lotes`),
  createLote:  (productId, body) => req('POST',   `/products/${productId}/lotes`, body),
  updateLote:  (loteId, body)    => req('PUT',    `/products/lotes/${loteId}`,    body),
  deleteLote:  (loteId)          => req('DELETE', `/products/lotes/${loteId}`),

  /* Muebles */
  getMuebles:    ()         => req('GET',    '/muebles'),
  getMueble:     (id)       => req('GET',    `/muebles/${id}`),
  createMueble:  (body)     => req('POST',   '/muebles',      body),
  updateMueble:  (id, body) => req('PUT',    `/muebles/${id}`, body),
  deleteMueble:  (id)       => req('DELETE', `/muebles/${id}`),

  /* Proveedores */
  getProveedores:   ()         => req('GET',    '/proveedores'),
  getProveedor:     (id)       => req('GET',    `/proveedores/${id}`),
  createProveedor:  (body)     => req('POST',   '/proveedores',       body),
  updateProveedor:  (id, body) => req('PUT',    `/proveedores/${id}`,  body),
  deleteProveedor:  (id)       => req('DELETE', `/proveedores/${id}`),

  /* Movimientos */
  getMovimientos: (params) => req('GET', '/movimientos?' + new URLSearchParams(params || {}).toString()),
  getMovResumen:  ()       => req('GET', '/movimientos/resumen'),

  /* Contabilidad */
  getContabilidad: () => req('GET', '/contabilidad'),
}
