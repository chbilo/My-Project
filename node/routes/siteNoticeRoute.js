const express = require('express')
const router = express.Router()
const siteNoticeController = require('../controllers/siteNoticeController')
const verifyJWT = require('../middleware/verifyJWT')

router.get('/', siteNoticeController.getSiteNotice)
router.put('/', verifyJWT('admin'), siteNoticeController.saveSiteNotice)

module.exports = router
