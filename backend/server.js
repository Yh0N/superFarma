require('dotenv').config()
const express   = require('express')
const cors      = require('cors')
const bcrypt    = require('bcryptjs')
const { randomUUID } = require('crypto')
const pool      = require('./src/config/db')
const authRoutes       = require('./src/routes/authRoutes')
const productRoutes    = require('./src/routes/productRoutes')
const muebleRoutes     = require('./src/routes/muebleRoutes')
const proveedorRoutes  = require('./src/routes/proveedorRoutes')
const movimientoRoutes    = require('./src/routes/movimientoRoutes')
const contabilidadRoutes  = require('./src/routes/contabilidadRoutes')
const authMiddleware   = require('./src/middleware/auth')

const app  = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

/* ── Routes ── */
app.get('/api/health', (_, res) => res.json({ ok: true, db: 'postgresql' }))
app.use('/api/auth',     authRoutes)
app.use('/api/products', authMiddleware, productRoutes)
app.use('/api/muebles',      authMiddleware, muebleRoutes)
app.use('/api/proveedores',  authMiddleware, proveedorRoutes)
app.use('/api/movimientos',    authMiddleware, movimientoRoutes)
app.use('/api/contabilidad',  authMiddleware, contabilidadRoutes)

/* ── 404 ── */
app.use((req, res) => {
  res.status(404).json({ error: `Ruta ${req.method} ${req.path} no encontrada` })
})

/* ── Error handler ── */
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

/* ── Init DB & start ── */
async function createTables(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          VARCHAR(36) PRIMARY KEY,
      username    VARCHAR(100) UNIQUE NOT NULL,
      nombre      VARCHAR(200),
      email       VARCHAR(200),
      password    VARCHAR(255) NOT NULL,
      rol         VARCHAR(50)  DEFAULT 'user',
      created_at  TIMESTAMP    DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS products (
      id           VARCHAR(36)    PRIMARY KEY,
      codigo       VARCHAR(100)   UNIQUE,
      nombre       VARCHAR(300)   NOT NULL,
      categoria    VARCHAR(100)   DEFAULT 'Medicamentos',
      laboratorio  VARCHAR(200),
      stock        INTEGER        DEFAULT 0,
      stock_min    INTEGER        DEFAULT 5,
      precio       DECIMAL(12,2)  DEFAULT 0,
      vencimiento  DATE,
      unidad       VARCHAR(50)    DEFAULT 'Unidad',
      ubicacion    VARCHAR(200),
      descripcion  TEXT,
      internacional BOOLEAN       DEFAULT FALSE,
      fecha_ingreso DATE          DEFAULT CURRENT_DATE,
      created_at   TIMESTAMP      DEFAULT NOW(),
      updated_at   TIMESTAMP      DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS lotes (
      id          VARCHAR(36) PRIMARY KEY,
      producto_id VARCHAR(36) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      cantidad    INTEGER     DEFAULT 0,
      vencimiento DATE,
      notas       TEXT,
      created_at  TIMESTAMP   DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS proveedores (
      id         VARCHAR(36)  PRIMARY KEY,
      nombre     VARCHAR(200) NOT NULL,
      nit        VARCHAR(50),
      telefono   VARCHAR(50),
      email      VARCHAR(150),
      direccion  TEXT,
      contacto   VARCHAR(200),
      notas      TEXT,
      created_at TIMESTAMP    DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS muebles (
      id         VARCHAR(36)  PRIMARY KEY,
      tipo       VARCHAR(10)  NOT NULL CHECK(tipo IN ('estante','abierto','vitrina','bodega')),
      nombre     VARCHAR(100) NOT NULL,
      secciones  INTEGER      DEFAULT 0,
      created_at TIMESTAMP    DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id          VARCHAR(36) PRIMARY KEY,
      producto_id VARCHAR(36) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      cantidad    INTEGER     NOT NULL,
      motivo      VARCHAR(200),
      user_id     VARCHAR(36) REFERENCES users(id),
      created_at  TIMESTAMP   DEFAULT NOW()
    );

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN proveedor_id VARCHAR(36) REFERENCES proveedores(id) ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN mueble_id VARCHAR(36) REFERENCES muebles(id) ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN seccion INTEGER;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN precio_costo DECIMAL(12,2) DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN invima_estado VARCHAR(20) DEFAULT 'vigente';
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN registro_invima VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN registro_sanitario VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN lote VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN presentacion VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN concentracion VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN numero_factura VARCHAR(100);
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE products ADD COLUMN internacional BOOLEAN DEFAULT FALSE;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    CREATE INDEX IF NOT EXISTS idx_products_codigo     ON products(codigo);
    CREATE INDEX IF NOT EXISTS idx_products_categoria  ON products(categoria);
    CREATE INDEX IF NOT EXISTS idx_products_vencimiento ON products(vencimiento);
    CREATE INDEX IF NOT EXISTS idx_lotes_producto_id   ON lotes(producto_id);

    DO $$ BEGIN
      ALTER TABLE muebles ADD COLUMN secciones INTEGER DEFAULT 0;
    EXCEPTION WHEN duplicate_column THEN NULL; END $$;

    DO $$ BEGIN
      ALTER TABLE muebles DROP CONSTRAINT IF EXISTS muebles_tipo_check;
      ALTER TABLE muebles ADD CONSTRAINT muebles_tipo_check CHECK (tipo IN ('estante','abierto','vitrina','bodega'));
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    -- La Bodega es una sola ubicación (sin cajas): secciones 0 y sin sección por producto
    UPDATE muebles SET secciones = 0 WHERE tipo = 'bodega' AND secciones <> 0;
    UPDATE products SET seccion = NULL WHERE mueble_id IN (SELECT id FROM muebles WHERE tipo = 'bodega');
  `)
}

async function seedAdmin(client) {
  const { rows } = await client.query("SELECT id FROM users WHERE username = 'admin'")
  if (!rows.length) {
    const hash = await bcrypt.hash('admin123', 10)
    await client.query(
      "INSERT INTO users (id, username, nombre, password, rol) VALUES ($1,'admin','Administrador',$2,'admin')",
      [randomUUID(), hash]
    )
    console.log('✓ Admin creado  →  usuario: admin  |  contraseña: admin123')
  }
}

/* Unidades del modelado 3D: 5 estantes con cajones, 4 estantes abiertos, 7 vitrinas
   y la bodega (una sola ubicación, sin cajas).
   Cada unidad faltante se crea (por nombre) al arrancar. */
async function seedMuebles(client) {
  const unidades = [
    ['Bodega',              'bodega',   0],
    ['Estante 1',           'estante',  8],
    ['Estante 2',           'estante',  8],
    ['Estante 3',           'estante',  8],
    ['Estante 4',           'estante',  8],
    ['Estante 5',           'estante',  8],
    ['Estante abierto 1',   'abierto',  6],
    ['Estante abierto 2',   'abierto',  6],
    ['Estante abierto 3',   'abierto',  6],
    ['Estante abierto 4',   'abierto',  5],
    ['Vitrina izquierda',   'vitrina',  4],
    ['Vitrina centro',      'vitrina',  4],
    ['Vitrina derecha',     'vitrina',  4],
    ['Vitrina del pasillo', 'vitrina',  4],
    ['Vitrina ancha 1',     'vitrina',  6],
    ['Vitrina angosta',     'vitrina',  6],
    ['Vitrina ancha 2',     'vitrina',  6],
  ]
  let creadas = 0
  for (const [nombre, tipo, secciones] of unidades) {
    const { rows } = await client.query('SELECT id FROM muebles WHERE nombre = $1', [nombre])
    if (!rows.length) {
      await client.query(
        'INSERT INTO muebles (id, tipo, nombre, secciones) VALUES ($1,$2,$3,$4)',
        [randomUUID(), tipo, nombre, secciones]
      )
      creadas++
    }
  }
  if (creadas > 0) console.log(`✓ Muebles del modelado 3D creados (${creadas} nuevas)`)
}

async function start() {
  const client = await pool.connect()
  try {
    await createTables(client)
    await seedAdmin(client)
    await seedMuebles(client)
    app.listen(PORT, () => {
      console.log(`🚀 SuperFarma API  →  http://localhost:${PORT}`)
      console.log(`📊 Base de datos   →  PostgreSQL (${process.env.DB_NAME || 'superfarma'})`)
    })
  } finally {
    client.release()
  }
}

start().catch((e) => {
  console.error('Error al iniciar:', e.message)
  process.exit(1)
})
