const CartNotice = require('../models/CartNotice')

const DEFAULT_NOTICE = {
  message: '',
  enabled: false
}

const getCartNotice = async (req, res) => {
  const notice = await CartNotice.findById('cart-notice').lean()
  res.json(notice || DEFAULT_NOTICE)
}

const saveCartNotice = async (req, res) => {
  const { message, enabled } = req.body

  if (typeof message !== 'string' || message.trim().length > 2000) {
    return res.status(400).json({ message: 'יש להזין הודעה באורך של עד 2,000 תווים' })
  }
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({ message: 'יש לבחור אם להציג את ההודעה בעגלה' })
  }
  if (enabled && !message.trim()) {
    return res.status(400).json({ message: 'יש לכתוב הודעה לפני שמפעילים אותה' })
  }

  const notice = await CartNotice.findByIdAndUpdate(
    'cart-notice',
    { message: message.trim(), enabled },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )

  res.json(notice)
}

module.exports = {
  getCartNotice,
  saveCartNotice
}
