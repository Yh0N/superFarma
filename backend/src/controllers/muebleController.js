const { randomUUID } = require('crypto')
const pool = require('../config/db')

const DEFAULT_SECCIONES = { estante: 8, abierto: 6, vitrina: 4, bodega: 0 }
const TIPOS = Object.keys(DEFAULT_SECCIONES)

const getAll = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        m.*,
        (SELECT COUNT(*)::int FROM products WHERE mueble_id = m.id) AS "productosCount"
      FROM muebles m
      ORDER BY m.tipo, m.nombre
    `)
    res.json(rows)
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const getDetalle = async (req, res) => {
  try {
    const { rows: mueble } = await pool.query('SELECT * FROM muebles WHERE id = $1', [req.params.id])
    if (!mueble.length) return res.status(404).json({ error: 'Mueble no encontrado' })

    const { rows: productos } = await pool.query(
      `SELECT id, nombre, codigo, stock, seccion, categoria
       FROM products WHERE mueble_id = $1 ORDER BY seccion, nombre`,
      [req.params.id]
    )
    res.json({ ...mueble[0], productos })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const create = async (req, res) => {
  const { tipo, nombre, secciones } = req.body
  if (!tipo || !nombre) return res.status(400).json({ error: 'tipo y nombre son requeridos' })
  if (!TIPOS.includes(tipo)) return res.status(400).json({ error: 'tipo debe ser estante, abierto, vitrina o bodega' })
  try {
    const n = tipo === 'bodega' ? 0 : (Number(secciones) || DEFAULT_SECCIONES[tipo])
    const { rows } = await pool.query(
      `INSERT INTO muebles (id, tipo, nombre, secciones) VALUES ($1, $2, $3, $4)
       RETURNING *, 0 AS "productosCount"`,
      [randomUUID(), tipo, nombre.trim(), n]
    )
    res.status(201).json(rows[0])
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un mueble con ese nombre' })
    res.status(500).json({ error: e.message })
  }
}

const update = async (req, res) => {
  const { nombre, secciones } = req.body
  if (!nombre && secciones === undefined) return res.status(400).json({ error: 'nombre o secciones son requeridos' })
  try {
    const { rows } = await pool.query(
      `UPDATE muebles SET
         nombre    = COALESCE($2, nombre),
         secciones = CASE WHEN $3::int IS NULL THEN secciones ELSE $3::int END
       WHERE id = $1 RETURNING *`,
      [req.params.id, nombre?.trim() || null, secciones !== undefined ? Number(secciones) : null]
    )
    if (!rows.length) return res.status(404).json({ error: 'Mueble no encontrado' })
    res.json(rows[0])
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const remove = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT COUNT(*)::int AS c FROM products WHERE mueble_id = $1',
      [req.params.id]
    )
    if (rows[0].c > 0) {
      return res.status(409).json({
        error: `No se puede eliminar: ${rows[0].c} producto(s) están en este mueble`
      })
    }
    const { rowCount } = await pool.query('DELETE FROM muebles WHERE id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Mueble no encontrado' })
    res.json({ ok: true })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

module.exports = { getAll, getDetalle, create, update, remove }
