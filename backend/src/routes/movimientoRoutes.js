const router = require('express').Router()
const c = require('../controllers/movimientoController')

router.get('/',        c.getAll)
router.get('/resumen', c.getResumen)

module.exports = router
