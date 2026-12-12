const mongoose = require('mongoose')

const cartNoticeSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: 'cart-notice'
  },
  message: {
    type: String,
    default: '',
    trim: true,
    maxlength: 2000
  },
  enabled: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('CartNotice', cartNoticeSchema)
