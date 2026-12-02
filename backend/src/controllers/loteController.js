const { randomUUID } = require('crypto')
const pool = require('../config/db')

const getLotes = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT *,
         TO_CHAR(vencimiento, 'YYYY-MM-DD')            AS vencimiento,
         TO_CHAR(created_at,  'YYYY-MM-DD HH24:MI:SS') AS "createdAt"
       FROM lotes WHERE producto_id = $1
       ORDER BY vencimiento ASC NULLS LAST`,
      [req.params.id]
    )
    res.json(rows)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

const createLote = async (req, res) => {
  const { cantidad = 0, vencimiento, notas } = req.body
  try {
    const id = randomUUID()
    const { rows } = await pool.query(
      `INSERT INTO lotes (id, producto_id, cantidad, vencimiento, notas)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *, TO_CHAR(vencimiento, 'YYYY-MM-DD') AS vencimiento`,
      [id, req.params.id, cantidad, vencimiento || null, notas || null]
    )
    await pool.query(
      'UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE id = $2',
      [cantidad, req.params.id]
    )
    res.status(201).json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

const updateLote = async (req, res) => {
  const { cantidad, vencimiento, notas } = req.body
  try {
    const old = await pool.query('SELECT cantidad, producto_id FROM lotes WHERE id = $1', [req.params.id])
    if (!old.rows.length) return res.status(404).json({ error: 'Lote no encontrado' })
    const diff = (cantidad ?? old.rows[0].cantidad) - old.rows[0].cantidad
    const { rows } = await pool.query(
      `UPDATE lotes SET
         cantidad    = COALESCE($2, cantidad),
         vencimiento = $3,
         notas       = $4
       WHERE id = $1
       RETURNING *, TO_CHAR(vencimiento, 'YYYY-MM-DD') AS vencimiento`,
      [req.params.id, cantidad, vencimiento || null, notas || null]
    )
    if (diff !== 0) {
      await pool.query(
        'UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE id = $2',
        [diff, old.rows[0].producto_id]
      )
    }
    res.json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

const deleteLote = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT cantidad, producto_id FROM lotes WHERE id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ error: 'Lote no encontrado' })
    await pool.query('DELETE FROM lotes WHERE id = $1', [req.params.id])
    await pool.query(
      'UPDATE products SET stock = GREATEST(0, stock - $1), updated_at = NOW() WHERE id = $2',
      [rows[0].cantidad, rows[0].producto_id]
    )
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

module.exports = { getLotes, createLote, updateLote, deleteLote }
