const SiteNotice = require('../models/SiteNotice')

const DEFAULT_NOTICE = {
  title: 'עדכון חשוב',
  message: 'האתר יפעל במתכונת מצומצמת.',
  startDate: '2026-12-13',
  endDate: '2027-01-03',
  contactPhones: ['058-324-0236', '050-411-0372'],
  enabled: true
}

const isDateOnly = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
}

const getSiteNotice = async (req, res) => {
  const notice = await SiteNotice.findById('site-notice').lean()
  res.json(notice || DEFAULT_NOTICE)
}

const saveSiteNotice = async (req, res) => {
  const { title, message, startDate, endDate, contactPhones, enabled } = req.body

  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
    return res.status(400).json({ message: 'יש להזין כותרת באורך של עד 120 תווים' })
  }
  if (typeof message !== 'string' || !message.trim() || message.trim().length > 2000) {
    return res.status(400).json({ message: 'יש להזין הודעה באורך של עד 2,000 תווים' })
  }
  if (!isDateOnly(startDate) || !isDateOnly(endDate) || startDate > endDate) {
    return res.status(400).json({ message: 'יש לבחור טווח תאריכים תקין' })
  }
  if (!Array.isArray(contactPhones) || contactPhones.length > 2) {
    return res.status(400).json({ message: 'ניתן להזין עד שני מספרי טלפון' })
  }
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({ message: 'יש לבחור אם להציג את ההודעה באתר' })
  }

  const normalizedPhones = []
  for (const phone of contactPhones) {
    if (typeof phone !== 'string') {
      return res.status(400).json({ message: 'מספר טלפון אינו תקין' })
    }

    const trimmedPhone = phone.trim()
    if (!trimmedPhone) continue
    const digits = trimmedPhone.replace(/\D/g, '')
    if (!/^\+?[\d\s()-]+$/.test(trimmedPhone) || digits.length < 7 || digits.length > 15) {
      return res.status(400).json({ message: 'מספר טלפון אינו תקין' })
    }
    normalizedPhones.push(trimmedPhone)
  }

  const notice = await SiteNotice.findByIdAndUpdate(
    'site-notice',
    {
      title: title.trim(),
      message: message.trim(),
      startDate,
      endDate,
      contactPhones: normalizedPhones,
      enabled
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )

  res.json(notice)
}

module.exports = {
  getSiteNotice,
  saveSiteNotice
}
