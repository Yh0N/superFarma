const { randomUUID } = require('crypto')
const pool = require('../config/db')

const FMT_PRODUCT = `
  p.id,
  p.codigo,
  p.nombre,
  p.categoria,
  p.laboratorio,
  p.stock,
  p.stock_min     AS "stockMin",
  p.precio,
  TO_CHAR(p.vencimiento,   'YYYY-MM-DD')            AS vencimiento,
  p.unidad,
  p.ubicacion,
  p.descripcion,
  p.precio_costo  AS "precioCosto",
  p.mueble_id     AS "muebleId",
  p.seccion,
  m.tipo          AS "muebleTipo",
  m.nombre        AS "muebleNombre",
  m.secciones     AS "muebleSecciones",
  p.proveedor_id  AS "proveedorId",
  pv.nombre       AS "proveedorNombre",
  p.invima_estado     AS "invimaEstado",
  p.registro_invima   AS "registroInvima",
  p.registro_sanitario AS "registroSanitario",
  p.lote              AS "lote",
  p.presentacion      AS "presentacion",
  p.concentracion     AS "concentracion",
  p.numero_factura    AS "numeroFactura",
  p.internacional     AS "internacional",
  TO_CHAR(p.fecha_ingreso, 'YYYY-MM-DD')            AS "fechaIngreso",
  TO_CHAR(p.created_at,    'YYYY-MM-DD HH24:MI:SS') AS "createdAt",
  TO_CHAR(p.updated_at,    'YYYY-MM-DD HH24:MI:SS') AS "updatedAt",
  (SELECT COUNT(*)::int FROM lotes WHERE producto_id = p.id) AS "lotesCount"
`
const FMT_JOIN = `
  FROM products p
  LEFT JOIN muebles     m  ON m.id  = p.mueble_id
  LEFT JOIN proveedores pv ON pv.id = p.proveedor_id
`

async function calcStats() {
  const { rows } = await pool.query(`
    SELECT
      COUNT(*)::int                                                             AS total,
      COALESCE(SUM(stock), 0)::int                                             AS "totalStock",
      COUNT(*) FILTER (WHERE stock > 0 AND stock <= stock_min)::int            AS low,
      COUNT(*) FILTER (WHERE stock = 0)::int                                   AS out,
      COUNT(*) FILTER (WHERE vencimiento IS NOT NULL
                         AND vencimiento <= CURRENT_DATE + INTERVAL '30 days')::int AS expired
    FROM products
  `)
  return rows[0]
}

const getAll = async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${FMT_PRODUCT} ${FMT_JOIN} ORDER BY p.nombre`)
    const stats = await calcStats()
    res.json({ products: rows, stats })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const getStats = async (req, res) => {
  try { res.json(await calcStats()) }
  catch (e) { res.status(500).json({ error: e.message }) }
}

const getByCodigo = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${FMT_PRODUCT} ${FMT_JOIN} WHERE p.codigo = $1`,
      [req.params.codigo]
    )
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' })
    res.json(rows[0])
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const create = async (req, res) => {
  const {
    codigo, nombre, categoria = 'Medicamentos', laboratorio,
    stock = 0, stockMin = 5, precio, precioCosto = 0,
    vencimiento, unidad = 'Unidad', ubicacion, descripcion,
    muebleId, seccion, proveedorId,
    invimaEstado = 'vigente', registroInvima, registroSanitario,
    lote, presentacion, concentracion, numeroFactura, fechaIngreso, internacional = false,
  } = req.body
  if (!nombre) return res.status(400).json({ error: 'El nombre es requerido' })
  if (precio === undefined || precio === null || precio === '') {
    return res.status(400).json({ error: 'El precio de venta es requerido' })
  }
  try {
    const id = randomUUID()
    const { rows } = await pool.query(
      `INSERT INTO products
         (id, codigo, nombre, categoria, laboratorio, stock, stock_min,
          precio, precio_costo, vencimiento, unidad, ubicacion, descripcion, mueble_id, seccion, proveedor_id,
          invima_estado, registro_invima, registro_sanitario, lote, presentacion, concentracion, numero_factura, fecha_ingreso, internacional)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
       RETURNING *,
         stock_min    AS "stockMin",
         precio_costo AS "precioCosto",
         TO_CHAR(vencimiento,   'YYYY-MM-DD')            AS vencimiento,
         TO_CHAR(fecha_ingreso, 'YYYY-MM-DD')            AS "fechaIngreso",
         TO_CHAR(created_at,    'YYYY-MM-DD HH24:MI:SS') AS "createdAt",
         TO_CHAR(updated_at,    'YYYY-MM-DD HH24:MI:SS') AS "updatedAt",
         0 AS "lotesCount"`,
      [id, codigo || null, nombre, categoria, laboratorio || null,
       stock, stockMin, precio, precioCosto, vencimiento || null,
       unidad, ubicacion || null, descripcion || null,
       muebleId || null, seccion || null, proveedorId || null,
       invimaEstado || 'vigente', registroInvima || null, registroSanitario || null,
       lote || null, presentacion || null, concentracion || null,
       numeroFactura || null, fechaIngreso || null, internacional === true]
    )
    res.status(201).json(rows[0])
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'El código ya existe' })
    res.status(500).json({ error: e.message })
  }
}

const update = async (req, res) => {
  const {
    codigo, nombre, categoria, laboratorio, stock,
    stockMin, precio, precioCosto, vencimiento, unidad, ubicacion, descripcion,
    muebleId, seccion, proveedorId,
    invimaEstado, registroInvima, registroSanitario,
    lote, presentacion, concentracion, numeroFactura, fechaIngreso, internacional,
  } = req.body
  try {
    const { rows } = await pool.query(
      `UPDATE products SET
         codigo       = COALESCE($2, codigo),
         nombre       = COALESCE($3, nombre),
         categoria    = COALESCE($4, categoria),
         laboratorio  = $5,
         stock        = COALESCE($6, stock),
         stock_min    = COALESCE($7, stock_min),
         precio       = COALESCE($8, precio),
         precio_costo = COALESCE($9, precio_costo),
         vencimiento  = $10,
         unidad       = COALESCE($11, unidad),
         ubicacion    = $12,
         descripcion  = $13,
         mueble_id    = $14,
         seccion      = $15,
         proveedor_id = $16,
         fecha_ingreso = COALESCE($17, fecha_ingreso),
         invima_estado = COALESCE($18, invima_estado),
         registro_invima = COALESCE($19, registro_invima),
         registro_sanitario = COALESCE($20, registro_sanitario),
         lote          = COALESCE($21, lote),
         presentacion  = COALESCE($22, presentacion),
         concentracion = COALESCE($23, concentracion),
         numero_factura = COALESCE($24, numero_factura),
         internacional = COALESCE($25, internacional),
         updated_at   = NOW()
       WHERE id = $1
       RETURNING *,
         stock_min    AS "stockMin",
         precio_costo AS "precioCosto",
         TO_CHAR(vencimiento,   'YYYY-MM-DD')            AS vencimiento,
         TO_CHAR(fecha_ingreso, 'YYYY-MM-DD')            AS "fechaIngreso",
         TO_CHAR(created_at,    'YYYY-MM-DD HH24:MI:SS') AS "createdAt",
         TO_CHAR(updated_at,    'YYYY-MM-DD HH24:MI:SS') AS "updatedAt"`,
      [req.params.id, codigo, nombre, categoria,
       laboratorio || null, stock, stockMin, precio, precioCosto ?? null,
       vencimiento || null, unidad, ubicacion || null, descripcion || null,
       muebleId || null, seccion || null, proveedorId || null,
       fechaIngreso || null, invimaEstado || null, registroInvima || null,
       registroSanitario || null, lote || null, presentacion || null,
       concentracion || null, numeroFactura || null,
       internacional === undefined ? undefined : internacional === true]
    )
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' })
    const cnt = (await pool.query('SELECT COUNT(*)::int AS c FROM lotes WHERE producto_id=$1', [req.params.id])).rows[0].c
    res.json({ ...rows[0], lotesCount: cnt })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const remove = async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Producto no encontrado' })
    res.json({ ok: true })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const adjustStock = async (req, res) => {
  const { cantidad, motivo } = req.body
  if (cantidad === undefined) return res.status(400).json({ error: 'Cantidad requerida' })
  try {
    const { rows } = await pool.query(
      `UPDATE products
       SET stock = stock + $2, updated_at = NOW()
       WHERE id = $1
       RETURNING *,
         stock_min AS "stockMin",
         TO_CHAR(vencimiento,   'YYYY-MM-DD')            AS vencimiento,
         TO_CHAR(fecha_ingreso, 'YYYY-MM-DD')            AS "fechaIngreso",
         TO_CHAR(created_at,    'YYYY-MM-DD HH24:MI:SS') AS "createdAt",
         TO_CHAR(updated_at,    'YYYY-MM-DD HH24:MI:SS') AS "updatedAt"`,
      [req.params.id, cantidad]
    )
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' })
    await pool.query(
      'INSERT INTO stock_movements (id, producto_id, cantidad, motivo, user_id) VALUES ($1,$2,$3,$4,$5)',
      [randomUUID(), req.params.id, cantidad, motivo || null, req.user?.id || null]
    )
    const cnt = (await pool.query('SELECT COUNT(*)::int AS c FROM lotes WHERE producto_id=$1', [req.params.id])).rows[0].c
    res.json({ ...rows[0], lotesCount: cnt })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

module.exports = { getAll, getStats, getByCodigo, create, update, remove, adjustStock }
