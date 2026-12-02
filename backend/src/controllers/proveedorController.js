const { randomUUID } = require('crypto')
const pool = require('../config/db')

const getAll = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.*,
        (SELECT COUNT(*)::int FROM products WHERE proveedor_id = p.id) AS "productosCount"
      FROM proveedores p ORDER BY p.nombre
    `)
    res.json(rows)
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const getOne = async (req, res) => {
  try {
    const { rows: prov } = await pool.query('SELECT * FROM proveedores WHERE id = $1', [req.params.id])
    if (!prov.length) return res.status(404).json({ error: 'Proveedor no encontrado' })
    const { rows: prods } = await pool.query(
      'SELECT id, nombre, codigo, stock, stock_min, categoria FROM products WHERE proveedor_id = $1 ORDER BY nombre',
      [req.params.id]
    )
    res.json({ ...prov[0], productos: prods })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const create = async (req, res) => {
  const { nombre, nit, telefono, email, direccion, contacto, notas } = req.body
  if (!nombre) return res.status(400).json({ error: 'El nombre es requerido' })
  try {
    const { rows } = await pool.query(
      `INSERT INTO proveedores (id, nombre, nit, telefono, email, direccion, contacto, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *, 0 AS "productosCount"`,
      [randomUUID(), nombre.trim(), nit||null, telefono||null, email||null, direccion||null, contacto||null, notas||null]
    )
    res.status(201).json(rows[0])
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un proveedor con ese nombre o NIT' })
    res.status(500).json({ error: e.message })
  }
}

const update = async (req, res) => {
  const { nombre, nit, telefono, email, direccion, contacto, notas } = req.body
  try {
    const { rows } = await pool.query(
      `UPDATE proveedores SET nombre=$2, nit=$3, telefono=$4, email=$5,
         direccion=$6, contacto=$7, notas=$8 WHERE id=$1 RETURNING *`,
      [req.params.id, nombre, nit||null, telefono||null, email||null, direccion||null, contacto||null, notas||null]
    )
    if (!rows.length) return res.status(404).json({ error: 'Proveedor no encontrado' })
    res.json(rows[0])
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const remove = async (req, res) => {
  try {
    await pool.query('UPDATE products SET proveedor_id = NULL WHERE proveedor_id = $1', [req.params.id])
    const { rowCount } = await pool.query('DELETE FROM proveedores WHERE id = $1', [req.params.id])
    if (!rowCount) return res.status(404).json({ error: 'Proveedor no encontrado' })
    res.json({ ok: true })
  } catch (e) { res.status(500).json({ error: e.message }) }
}

module.exports = { getAll, getOne, create, update, remove }
