const pool = require('../config/db')

const getAll = async (req, res) => {
  try {
    const { desde, hasta, producto_id, tipo } = req.query

    const conditions = []
    const params = []
    let i = 1

    if (desde) { conditions.push(`sm.created_at >= $${i++}`); params.push(desde) }
    if (hasta) { conditions.push(`sm.created_at <= $${i++}`); params.push(hasta + 'T23:59:59') }
    if (producto_id) { conditions.push(`sm.producto_id = $${i++}`); params.push(producto_id) }
    if (tipo === 'entrada') { conditions.push(`sm.cantidad > 0`) }
    if (tipo === 'salida')  { conditions.push(`sm.cantidad < 0`) }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''

    const { rows } = await pool.query(`
      SELECT
        sm.id,
        sm.cantidad,
        sm.motivo,
        TO_CHAR(sm.created_at, 'YYYY-MM-DD HH24:MI:SS') AS fecha,
        sm.producto_id AS "productoId",
        p.nombre       AS "productoNombre",
        p.codigo       AS "productoCodigo",
        u.username     AS usuario,
        u.nombre       AS "usuarioNombre"
      FROM stock_movements sm
      LEFT JOIN products p ON p.id = sm.producto_id
      LEFT JOIN users    u ON u.id = sm.user_id
      ${where}
      ORDER BY sm.created_at DESC
      LIMIT 500
    `, params)

    res.json(rows)
  } catch (e) { res.status(500).json({ error: e.message }) }
}

const getResumen = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        DATE(created_at) AS dia,
        SUM(CASE WHEN cantidad > 0 THEN cantidad ELSE 0 END)::int  AS entradas,
        SUM(CASE WHEN cantidad < 0 THEN ABS(cantidad) ELSE 0 END)::int AS salidas,
        COUNT(*)::int AS total
      FROM stock_movements
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY dia ASC
    `)
    res.json(rows)
  } catch (e) { res.status(500).json({ error: e.message }) }
}

module.exports = { getAll, getResumen }
