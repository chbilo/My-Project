const mongoose = require('mongoose')

const siteNoticeSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: 'site-notice'
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  startDate: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/
  },
  endDate: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/
  },
  contactPhones: {
    type: [String],
    default: []
  },
  enabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('SiteNotice', siteNoticeSchema)
