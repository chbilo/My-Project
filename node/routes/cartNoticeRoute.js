const express = require('express')
const router = express.Router()
const cartNoticeController = require('../controllers/cartNoticeController')
const verifyJWT = require('../middleware/verifyJWT')

router.get('/', cartNoticeController.getCartNotice)
router.put('/', verifyJWT('admin'), cartNoticeController.saveCartNotice)

module.exports = router
