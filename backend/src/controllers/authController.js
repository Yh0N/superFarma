const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { randomUUID } = require('crypto')
const pool = require('../config/db')

const sign = (user) =>
  jwt.sign(
    { id: user.id, username: user.username, rol: user.rol, nombre: user.nombre },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '24h' }
  )

const login = async (req, res) => {
  const { username, password } = req.body
  if (!username || !password)
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' })
  try {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    )
    if (!rows.length) return res.status(401).json({ error: 'Credenciales inválidas' })
    const user = rows[0]
    const valid = await bcrypt.compare(password, user.password)
    if (!valid) return res.status(401).json({ error: 'Credenciales inválidas' })
    res.json({
      token: sign(user),
      user: { id: user.id, username: user.username, nombre: user.nombre, rol: user.rol },
    })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

const register = async (req, res) => {
  const { username, nombre, email, password, rol = 'user' } = req.body
  if (!username || !password)
    return res.status(400).json({ error: 'Usuario y contraseña requeridos' })
  try {
    const id = randomUUID()
    const hash = await bcrypt.hash(password, 10)
    const { rows } = await pool.query(
      `INSERT INTO users (id, username, nombre, email, password, rol)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, username, nombre, rol`,
      [id, username, nombre || username, email || null, hash, rol]
    )
    const user = rows[0]
    res.status(201).json({ token: sign(user), user })
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'El usuario ya existe' })
    res.status(500).json({ error: e.message })
  }
}

const me = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, username, nombre, email, rol FROM users WHERE id = $1',
      [req.user.id]
    )
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' })
    res.json(rows[0])
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

module.exports = { login, register, me }
