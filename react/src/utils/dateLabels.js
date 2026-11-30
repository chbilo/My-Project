import { HDate } from '@hebcal/core'

const useHebrewWeekendLabel = (formattedDate) =>
  formattedDate.replace(/יום שבת/g, 'מוצאי שבת')

const formatHebrewDate = (value, options) => {
  if (!value) return ''

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return useHebrewWeekendLabel(
    date.toLocaleDateString('he-IL', options)
  )
}

const formatGregorianDate = (value) => {
  if (!value) return ''

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const formatHebrewCalendarDate = (value, { includeWeekday = false } = {}) => {
  const date = value instanceof Date
    ? value
    : /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00`)
      : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const weekday = includeWeekday
    ? useHebrewWeekendLabel(
        date.toLocaleDateString('he-IL', { weekday: 'long' })
      )
    : ''
  const hdate = new HDate(date)
  const gematria = hdate.renderGematriya()
    .trim()
    .replace(/[\u0591-\u05c7]/g, '')
    .replace(/["״׳]/g, '')

  return [weekday, gematria].filter(Boolean).join(' ')
}

export { formatHebrewDate, formatGregorianDate, formatHebrewCalendarDate }
