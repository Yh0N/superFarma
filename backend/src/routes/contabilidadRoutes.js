const express = require('express')
const router  = express.Router()
const { getResumen } = require('../controllers/contabilidadController')

router.get('/', getResumen)

module.exports = router
