const router = require('express').Router()
const p = require('../controllers/productController')
const l = require('../controllers/loteController')

/* El orden importa: rutas fijas antes que :id */
router.get('/stats',          p.getStats)
router.get('/codigo/:codigo', p.getByCodigo)

router.get('/',    p.getAll)
router.post('/',   p.create)
router.put('/:id', p.update)
router.delete('/:id', p.remove)

router.post('/:id/stock',  p.adjustStock)
router.get('/:id/lotes',   l.getLotes)
router.post('/:id/lotes',  l.createLote)

/* Lote CRUD */
router.put('/lotes/:loteId',    l.updateLote)
router.delete('/lotes/:loteId', l.deleteLote)

module.exports = router
