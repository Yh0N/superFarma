const pool = require('../config/db')

const getResumen = async (req, res) => {
  try {
    const [global, porCategoria, topProductos, perdidas] = await Promise.all([

      pool.query(`
        SELECT
          COALESCE(SUM(stock * precio_costo), 0)::NUMERIC(14,2)              AS "valorCosto",
          COALESCE(SUM(stock * precio), 0)::NUMERIC(14,2)                    AS "valorVenta",
          COALESCE(SUM(stock * (precio - precio_costo)), 0)::NUMERIC(14,2)   AS "gananciaPotencial",
          CASE
            WHEN SUM(CASE WHEN precio > 0 THEN stock * precio ELSE 0 END) > 0
            THEN ROUND(
              (1 - SUM(CASE WHEN precio > 0 THEN stock * precio_costo ELSE 0 END)::NUMERIC
                 / SUM(CASE WHEN precio > 0 THEN stock * precio      ELSE 0 END)::NUMERIC
              ) * 100, 1)
            ELSE 0
          END AS "margenPromedio"
        FROM products
        WHERE stock > 0
      `),

      pool.query(`
        SELECT
          categoria,
          COUNT(*)::int                                                               AS total,
          COALESCE(SUM(stock * precio_costo), 0)::NUMERIC(14,2)                     AS "valorCosto",
          COALESCE(SUM(stock * precio), 0)::NUMERIC(14,2)                           AS "valorVenta",
          COALESCE(SUM(stock * (precio - precio_costo)), 0)::NUMERIC(14,2)          AS "gananciaPotencial",
          CASE
            WHEN SUM(CASE WHEN precio > 0 THEN stock * precio ELSE 0 END) > 0
            THEN ROUND(
              (1 - SUM(CASE WHEN precio > 0 THEN stock * precio_costo ELSE 0 END)::NUMERIC
                 / SUM(CASE WHEN precio > 0 THEN stock * precio      ELSE 0 END)::NUMERIC
              ) * 100, 1)
            ELSE 0
          END AS margen
        FROM products
        WHERE stock > 0
        GROUP BY categoria
        ORDER BY "gananciaPotencial" DESC
      `),

      pool.query(`
        SELECT
          nombre,
          categoria,
          stock,
          precio_costo::NUMERIC(12,2)                              AS "precioCosto",
          precio::NUMERIC(12,2)                                    AS precio,
          (precio - precio_costo)::NUMERIC(12,2)                  AS "margenUnit",
          CASE WHEN precio > 0
            THEN ROUND((precio - precio_costo) / precio * 100, 1)
            ELSE 0
          END                                                      AS "margenPct",
          (stock * (precio - precio_costo))::NUMERIC(14,2)        AS "gananciaPotencial"
        FROM products
        WHERE stock > 0 AND precio > 0 AND precio_costo > 0
        ORDER BY "gananciaPotencial" DESC
        LIMIT 15
      `),

      pool.query(`
        SELECT
          COALESCE(SUM(
            CASE WHEN vencimiento < CURRENT_DATE THEN stock * precio_costo ELSE 0 END
          ), 0)::NUMERIC(14,2)   AS "perdidaVencidos",
          COALESCE(SUM(
            CASE WHEN stock = 0 THEN stock_min * precio_costo ELSE 0 END
          ), 0)::NUMERIC(14,2)   AS "perdidaFaltantes",
          COUNT(CASE WHEN vencimiento < CURRENT_DATE THEN 1 END)::int  AS "productosVencidos",
          COUNT(CASE WHEN stock = 0 THEN 1 END)::int                   AS "productosAgotados"
        FROM products
      `)
    ])

    res.json({
      global:       global.rows[0],
      porCategoria: porCategoria.rows,
      topProductos: topProductos.rows,
      perdidas:     perdidas.rows[0],
    })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

module.exports = { getResumen }
