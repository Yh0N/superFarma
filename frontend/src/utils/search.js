export function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function levenshtein(a, b) {
  if (!a.length) return b.length
  if (!b.length) return a.length
  const m = a.length, n = b.length
  let prev = new Array(n + 1)
  for (let j = 0; j <= n; j++) prev[j] = j
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1)
    cur[0] = i
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
    }
    prev = cur
  }
  return prev[n]
}

function isSubsequence(q, hay) {
  let i = 0
  for (let j = 0; j < hay.length && i < q.length; j++) {
    if (q[i] === hay[j]) i++
  }
  return i === q.length
}

export function scoreProduct(p, q) {
  q = normalize(q)
  const nombre = normalize(p.nombre)
  const codigo = normalize(p.codigo)
  const lab    = normalize(p.laboratorio)
  const cat    = normalize(p.categoria)
  const conc   = normalize(p.concentracion)
  const pres   = normalize(p.presentacion)
  const hay    = `${nombre} ${codigo} ${lab} ${cat} ${conc} ${pres}`
  const hayShort = `${nombre} ${codigo}`
  const qTokens = q.split(' ').filter(Boolean)

  let score = 0

  // Código: igual / prefijo / substring
  if (codigo && codigo === q) score += 300
  else if (codigo && codigo.startsWith(q)) score += 120
  else if (codigo && codigo.includes(q)) score += 70

  // Nombre: prefijo / contiene / subsecuencia (tolerancia a letras sueltas)
  const nIdx = nombre.indexOf(q)
  if (nIdx === 0) score += 160
  else if (nIdx > 0) score += 90
  else if (hayShort.includes(q)) score += 60
  else if (isSubsequence(q, hayShort)) score += 35

  // Todos los tokens presentes
  if (qTokens.length > 1 && qTokens.every(t => hay.includes(t))) score += 30

  // Typos cortos (Levenshtein contra nombre + código)
  if (q.length >= 3 && q.length <= 14) {
    const d1 = levenshtein(q, nombre.slice(0, Math.min(nombre.length, q.length + 6)))
    const d2 = codigo ? levenshtein(q, codigo) : 9
    const d = Math.min(d1, d2)
    if (d <= Math.max(1, Math.floor(q.length * 0.3))) score += 45 - d * 7
  }

  // Énfasis en productos con stock
  if (score > 0 && (p.stock || 0) > 0) score += 8

  return score
}

export function searchProducts(products, query, limit = 12) {
  const q = normalize(query)
  if (!q) return { results: [], exact: null }

  const scored = products
    .map(p => ({ p, score: scoreProduct(p, q) }))
    .filter(s => s.score > 0)

  scored.sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre))

  const exact = scored.find(s => normalize(s.p.codigo) === q)?.p || null
  return { results: scored.slice(0, limit).map(s => s.p), exact }
}

export function exactHitExists(products, query) {
  const q = normalize(query)
  if (!q) return false
  return products.some(p => {
    const nombre = normalize(p.nombre)
    const codigo = normalize(p.codigo)
    const hay = `${nombre} ${codigo}`
    return hay.includes(q)
  })
}

export function buildSegments(text, query) {
  if (!text) return [{ text: '', hit: false }]
  const q = normalize(query)
  const n = normalize(text)
  if (!q) return [{ text, hit: false }]

  let start = -1, len = 0
  const idx = n.indexOf(q)
  if (idx >= 0) { start = idx; len = q.length }
  else {
    const t = q.split(' ')[0]
    const i2 = n.indexOf(t)
    if (i2 >= 0) { start = i2; len = t.length }
  }
  if (start < 0) return [{ text, hit: false }]

  return [
    { text: text.slice(0, start), hit: false },
    { text: text.slice(start, start + len), hit: true },
    { text: text.slice(start + len), hit: false },
  ].filter(s => s.text.length > 0)
}
