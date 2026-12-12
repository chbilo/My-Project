import { useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { getUploadUrl } from '../../api/axios'
import { CartContext } from '../../contexts/CartContext'
import { AuthContext } from '../../contexts/AuthContext'
import DatePicker from '../../components/DatePicker'
import addIcon from '../../assets/icons/add.gif'
import { getCategoryPath, ITEM_CATEGORIES } from '../../constants/itemCategories'
import { formatHebrewCalendarDate } from '../../utils/dateLabels'

const addDaysToDate = (date, days) => {
  const result = new Date(`${date}T00:00:00`)
  result.setDate(result.getDate() + days)
  return result
}

const formatRentalDate = (date) => formatHebrewCalendarDate(date, {
  includeWeekday: true,
})

const CHAIR_COVERS_LIMIT = 60
const CHAIR_COVERS_STOCK_DISPLAY = 60
const isChairCover = (item) =>
  item.category === 'מפות' && item.subcategory === 'כיסויים לכסאות'

const getDisplayedStock = (item, items) => {
  if (isChairCover(item)) return CHAIR_COVERS_STOCK_DISPLAY
  return item.maxQuantity
}

const Cart = () => {
  const { items, removeItem, updateQuantity, totalItems, clearCart, cartLoading } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  const [eventDate, setEventDate] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showOrderReminder, setShowOrderReminder] = useState(false)
  const [error, setError] = useState('')
  const [cartNotice, setCartNotice] = useState('')
  const [unavailableItems, setUnavailableItems] = useState({})
  const orderReminderDialogRef = useRef(null)
  const today = new Date().toISOString().split('T')[0]
  const cartCategories = [...new Set(items.map((item) => item.category))]
  const baseRentalCostBreakdown = ITEM_CATEGORIES
    .filter((category) => cartCategories.includes(category.name))
    .map(({ name, rentalLabel, rentalFee }) => ({ name, label: rentalLabel, fee: rentalFee }))
  const itemExtraCostBreakdown = items
    .filter((item) => Number(item.extraRentalFee) > 0)
    .map((item) => ({
      name: `extra-${item.itemId}`,
      label: `${item.code || item.title || 'כלי'} — תוספת ×${item.quantity}`,
      fee: Number(item.extraRentalFee) * item.quantity,
      isExtra: true
    }))
  const rentalCostBreakdown = [...baseRentalCostBreakdown, ...itemExtraCostBreakdown]
  const unknownCategories = cartCategories.filter(
    (categoryName) => !ITEM_CATEGORIES.some((category) => category.name === categoryName)
  )
  const chairCoverQuantity = items
    .filter(isChairCover)
    .reduce((total, item) => total + Number(item.quantity), 0)
  const chairCoverTypesCount = new Set(
    items.filter(isChairCover).map((item) => item.itemId)
  ).size
  const totalRentalCost = rentalCostBreakdown.reduce((total, category) => total + category.fee, 0)
  const returnDates = eventDate
    ? baseRentalCostBreakdown.map((category) => ({
        ...category,
        date: formatRentalDate(addDaysToDate(eventDate, category.name === 'מפות' ? 3 : 1))
      }))
    : []

  useEffect(() => {
    const dialog = orderReminderDialogRef.current
    if (!dialog) return

    if (showOrderReminder && !dialog.open) dialog.showModal()
    if (!showOrderReminder && dialog.open) dialog.close()
  }, [showOrderReminder])

  useEffect(() => {
    let isActive = true
    const loadCartNotice = async () => {
      try {
        const response = await api.get('cart-notice')
        if (isActive && response.data.enabled) {
          setCartNotice(response.data.message)
        }
      } catch (noticeError) {
        console.error('Failed to load the cart notice', noticeError)
      }
    }

    loadCartNotice()
    return () => { isActive = false }
  }, [])

  useEffect(() => {
    if (items.length === 0) {
      setUnavailableItems({})
      return
    }

    let cancelled = false
    const checkCurrentAvailability = async () => {
      setUnavailableItems({})
      try {
        const params = eventDate ? { eventDate } : {}
        const response = await api.get('items', { params })
        const currentItems = new Map(response.data.map((item) => [item._id, item]))
        const unavailable = items.reduce((result, item) => {
            const currentItem = currentItems.get(item.itemId)
            if (!currentItem || !currentItem.isAvailable || currentItem.quantity <= 0) {
              result[item.itemId] = 'המוצר כבר לא זמין'
            } else if (
              eventDate &&
              (!currentItem.availableOnDate || item.quantity > currentItem.availableQuantity)
            ) {
              result[item.itemId] = 'המוצר לא זמין בתאריך שנבחר'
            }
            return result
          }, {})

        if (!cancelled) setUnavailableItems(unavailable)
      } catch (err) {
        console.error('Failed to check cart availability', err)
      }
    }

    checkCurrentAvailability()
    return () => { cancelled = true }
  }, [items, eventDate])

  const handleQuantityChange = (itemId, value, maxQuantity) => {
    const parsed = parseInt(value, 10)
    if (Number.isNaN(parsed)) return

    const currentItem = items.find((item) => item.itemId === itemId)
    const otherChairCoverQuantity = items
      .filter((item) => item.itemId !== itemId && isChairCover(item))
      .reduce((total, item) => total + Number(item.quantity), 0)
    const chairCoverLimit = currentItem && isChairCover(currentItem)
      ? CHAIR_COVERS_LIMIT - otherChairCoverQuantity
      : parsed
    const stockLimit = maxQuantity > 0 ? maxQuantity : parsed
    const max = Math.min(stockLimit, chairCoverLimit)
    updateQuantity(itemId, Math.min(Math.max(1, parsed), max))
  }

  const buildGroups = () => {
    const tablecloths = items.filter((item) => item.category === 'מפות')
    const others = items.filter((item) => item.category !== 'מפות')
    const toGroup = (list) => ({
      items: list.map((item) => ({
        item: item.itemId,
        quantity: item.quantity
      }))
    })

    const groups = []
    if (tablecloths.length) groups.push(toGroup(tablecloths))
    if (others.length) groups.push(toGroup(others))
    return groups
  }

  const handleSubmitOrder = (e) => {
    e.preventDefault()
    setError('')

    if (!eventDate) {
      setError('יש לבחור תאריך אירוע')
      return
    }

    if (!termsAccepted) {
      setError('יש לאשר את תקנון ההשאלה לפני שליחת ההזמנה.')
      return
    }

    if (unknownCategories.length > 0) {
      setError(`לא ניתן לחשב את עלות ההשאלה עבור הקטגוריות: ${unknownCategories.join(', ')}`)
      return
    }

    if (chairCoverQuantity > CHAIR_COVERS_LIMIT) {
      setError('ניתן להזמין עד 60 כיסויים לכסאות בהזמנה אחת.')
      return
    }

    setShowOrderReminder(true)
  }

  const handleConfirmOrder = async () => {
    setError('')
    setSubmitting(true)
    try {
      const availabilityResponse = await api.get('items', { params: { eventDate } })
      const availableItems = new Map(
        availabilityResponse.data.map((item) => [item._id, item])
      )
      const unavailableItem = items.find((item) => {
        const currentItem = availableItems.get(item.itemId)
        return !currentItem || !currentItem.isAvailable || !currentItem.availableOnDate || item.quantity > currentItem.availableQuantity
      })

      if (unavailableItem) {
        const currentItem = availableItems.get(unavailableItem.itemId)
        setError(
          currentItem
            ? `המלאי של ${currentItem.code || currentItem.title} אינו מספיק לתאריך שנבחר. נותרו ${currentItem.availableQuantity ?? 0} יחידות.`
            : 'אחד מהמוצרים בעגלה כבר אינו זמין.'
        )
        return
      }

      await api.post('rentals', {
        eventDate,
        groups: buildGroups()
      })
      clearCart()
      navigate('/my-orders', {
        state: {
          successMessage: 'ההזמנה נשלחה בהצלחה וממתינה לאישור. יש להתקשר לאישור בתוך 24 שעות למספר',
          showInspirationInvite: true,
          rentalCostBreakdown,
          totalRentalCost,
          eventDate
        }
      })
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'שליחת ההזמנה נכשלה')
    } finally {
      setSubmitting(false)
    }
  }

  if (cartLoading) {
    return (
      <main id='main-content' tabIndex={-1} className='cart-page'>
        <h1>העגלה שלי</h1>
        <p>טוען עגלה...</p>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main id='main-content' tabIndex={-1} className='cart-page'>
        <h1>העגלה שלי</h1>
        <section className='empty-cart' aria-labelledby='empty-cart-title'>
          <p className='empty-cart-icon' aria-hidden='true'>+</p>
          <h2 id='empty-cart-title'>העגלה ריקה</h2>
          <p>הוסיפו פריטים לקטגוריה שמתאימה לכם כדי להתחיל הזמנה.</p>
          <div className='empty-cart-categories'>
            {ITEM_CATEGORIES.map((category) => (
              <Link key={category.slug} to={getCategoryPath(category.slug)}>
                הוסיפו {category.name}
              </Link>
            ))}
          </div>
        </section>
      </main>
    )
  }

  return (
    <main id='main-content' tabIndex={-1} className='cart-page'>
      <h1>העגלה שלי</h1>
      <p className='cart-summary'>{totalItems} פריטים בעגלה</p>
      {chairCoverTypesCount >= 2 && (
        <p className='chair-covers-order-limit' role='note'>
          ניתן להזמין עד 60 כיסויים בהזמנה אחת
        </p>
      )}

      <ul className='cart-list'>
        {items.map((item) => (
          <li
            key={item.itemId}
            className={`cart-item${unavailableItems[item.itemId] ? ' cart-item-unavailable' : ''}`}
          >
            {item.image && (
              <img
                src={getUploadUrl(item.image)}
                alt={item.code || item.title}
                className='cart-item-image'
              />
            )}
            <div className='cart-item-details'>
              <h2>{item.code || item.title}</h2>
              {unavailableItems[item.itemId] && (
                <p className='cart-item-unavailable-message'>{unavailableItems[item.itemId]}</p>
              )}
              {item.category && <p className='cart-item-category'>{item.category}{item.subcategory && ` > ${item.subcategory}`}</p>}
              {item.size && <p className='cart-item-meta'><strong>גודל:</strong> {item.size}</p>}
              {item.material && <p className='cart-item-meta'><strong>חומר:</strong> {item.material}</p>}
              {Number(item.extraRentalFee) > 0 && (
                <p className='cart-item-meta'><strong>תוספת ליחידה:</strong> {Number(item.extraRentalFee)} ש"ח</p>
              )}
              <label className='cart-quantity-label'>
                כמות
                <input
                  type='number'
                  min='1'
                  max={item.maxQuantity > 0 ? getDisplayedStock(item, items) || undefined : isChairCover(item) ? CHAIR_COVERS_LIMIT : undefined}
                  value={item.quantity}
                  onChange={(e) => handleQuantityChange(item.itemId, e.target.value, item.maxQuantity)}
                  className='cart-quantity-input'
                />
              </label>
              {item.maxQuantity > 0 && (
                <p className='cart-item-stock'>מלאי זמין: {getDisplayedStock(item, items)}</p>
              )}
              <button
                type='button'
                className='cart-remove-btn'
                onClick={() => removeItem(item.itemId)}
              >
                הסר מהעגלה
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className='cart-actions'>
        <button type='button' className='cart-clear-btn' onClick={clearCart}>
          נקה עגלה
        </button>
        <Link to='/items/maps' className='cart-link'>הוסף עוד פריטים</Link>
      </div>

      {!user ? (
        <section className='cart-login-prompt'>
          <p>כדי לשלוח הזמנה, יש להתחבר לחשבון.</p>
          <Link to='/profile/login' className='cart-login-link nav-dropdown-link-with-icon'>
            <img className='nav-dropdown-link-icon' src={addIcon} alt='' />התחברות
          </Link>
        </section>
      ) : (
        <section className='cart-checkout'>
          <h2>שליחת הזמנה</h2>
          <section className='cart-rental-cost' aria-label='חישוב עלות ההשאלה'>
            <h3>עלות ההשאלה</h3>
            {unknownCategories.length > 0 ? (
              <p className='error-message' role='alert'>
                אין תעריף מוגדר עבור: {unknownCategories.join(', ')}.
              </p>
            ) : rentalCostBreakdown.length > 0 ? (
              <>
                <ul>
                  {rentalCostBreakdown.map((category) => (
                    <li key={category.name}>
                      <span>{category.label}{category.isExtra ? '' : ' (ללא הגבלת כמות)'}</span>
                      <strong>{category.fee} ש"ח</strong>
                    </li>
                  ))}
                </ul>
                <p className='cart-rental-cost-total'>
                  <span>סה"כ לתשלום</span>
                  <strong>{totalRentalCost} ש"ח</strong>
                </p>
                <p className='cart-rental-equation'>
                  חישוב: {rentalCostBreakdown.map((category) => category.fee).join(' + ')} = {totalRentalCost} ש"ח
                </p>
              </>
            ) : (
              <p>לא ניתן לחשב את עלות ההשאלה כרגע.</p>
            )}
          </section>
          <form onSubmit={handleSubmitOrder} className='cart-checkout-form'>
            <label>תאריך אירוע<DatePicker value={eventDate} min={today} onChange={setEventDate} /></label>
            {cartNotice && <p className='cart-notice-message' role='note'>{cartNotice}</p>}
            {eventDate && (
              <section className='cart-date-summary' aria-live='polite' aria-label='תאריכי איסוף והחזרה'>
                <h3>מועדי איסוף והחזרה</h3>
                <p>
                  <strong>איסוף:</strong> {formatRentalDate(addDaysToDate(eventDate, -1))} — יום לפני האירוע.
                </p>
                {returnDates.map((category) => (
                  <p key={category.name}>
                    <strong>החזרת {category.label}:</strong> {category.date}
                    {category.name === 'מפות' ? ' — שלושה ימים אחרי האירוע.' : ' — יום אחרי האירוע.'}
                  </p>
                ))}
                <p className='cart-date-summary-note'>
                  האיסוף וההחזרה מתקיימים לאחר 19:30. יש להתקשר בין 9:00 ל-12:00 כדי לתאם את השעה.
                </p>
              </section>
            )}
            <label className='cart-terms-acceptance'>
              <input
                type='checkbox'
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                required
              />
              <span>קראתי ואני מאשר/ת את <Link to='/terms'>תקנון ההשאלה</Link>.</span>
            </label>
            {error && <p className='error-message' role='alert'>{error}</p>}
            <button type='submit' disabled={submitting}>
              {submitting ? 'שולח...' : 'שלח הזמנה'}
            </button>
          </form>
        </section>
      )}
      <dialog
        ref={orderReminderDialogRef}
        className='cart-order-reminder'
        aria-labelledby='cart-order-reminder-title'
        onCancel={() => setShowOrderReminder(false)}
        onClose={() => setShowOrderReminder(false)}
      >
        <p className='cart-order-reminder-eyebrow'>רגע לפני ששולחים</p>
        <h2 id='cart-order-reminder-title'>חשוב להתקשר לאישור ההזמנה!</h2>
        <p className='cart-order-reminder-message'>
          אחרי שליחת ההזמנה צריך להתקשר לגמ"ח למספר{' '}
          <a href='tel:0527140236'>052-7140236</a>{' '}
          ולקבל אישור בתוך <strong>24 שעות</strong>.
        </p>
        <p className='cart-order-reminder-warning'>
          אם לא תתקשרו בתוך 24 שעות, ההזמנה תבוטל.
        </p>
        {error && <p className='error-message' role='alert'>{error}</p>}
        <div className='cart-order-reminder-actions'>
          <button
            type='button'
            className='cart-order-reminder-cancel'
            onClick={() => setShowOrderReminder(false)}
            disabled={submitting}
          >
            חזרה לעגלה
          </button>
          <button
            type='button'
            className='cart-order-reminder-confirm'
            onClick={handleConfirmOrder}
            disabled={submitting}
          >
            {submitting ? 'שולח...' : 'הבנתי, שלח הזמנה'}
          </button>
        </div>
      </dialog>
    </main>
  )
}

export default Cart
