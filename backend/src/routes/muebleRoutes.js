const router = require('express').Router()
const m = require('../controllers/muebleController')

router.get('/',       m.getAll)
router.get('/:id',    m.getDetalle)
router.post('/',      m.create)
router.put('/:id',    m.update)
router.delete('/:id', m.remove)

module.exports = router
