import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../../contexts/AuthContext'
import api from '../../api/axios'
import AdminShell from './AdminShell'

const EMPTY_NOTICE = {
  title: '',
  message: '',
  startDate: '',
  endDate: '',
  contactPhones: ['', ''],
  enabled: true
}

const AdminSiteNotice = () => {
  const { user } = useContext(AuthContext)
  const [notice, setNotice] = useState(EMPTY_NOTICE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (user?.role !== 'admin') {
      setLoading(false)
      return undefined
    }

    let isActive = true
    const loadNotice = async () => {
      try {
        const response = await api.get('site-notice')
        if (isActive) {
          setNotice({
            ...EMPTY_NOTICE,
            ...response.data,
            contactPhones: [
              response.data.contactPhones?.[0] || '',
              response.data.contactPhones?.[1] || ''
            ]
          })
        }
      } catch (loadError) {
        if (isActive) {
          setError(loadError.response?.data?.message || loadError.message || 'לא ניתן לטעון את ההודעה')
        }
      } finally {
        if (isActive) setLoading(false)
      }
    }

    loadNotice()
    return () => { isActive = false }
  }, [user])

  if (!user || user.role !== 'admin') {
    return <main id='main-content' tabIndex={-1} className='admin-page'><h1>אין גישה</h1><p>עבור דף זה דרוש משתמש מנהל.</p></main>
  }

  const updateField = (field, value) => {
    setNotice((current) => ({ ...current, [field]: value }))
    setError('')
    setSuccess('')
  }

  const updatePhone = (index, value) => {
    setNotice((current) => {
      const contactPhones = [...current.contactPhones]
      contactPhones[index] = value
      return { ...current, contactPhones }
    })
    setError('')
    setSuccess('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.put('site-notice', notice)
      setNotice({
        ...response.data,
        contactPhones: [
          response.data.contactPhones?.[0] || '',
          response.data.contactPhones?.[1] || ''
        ]
      })
      setSuccess('ההודעה נשמרה בהצלחה')
    } catch (saveError) {
      setError(saveError.response?.data?.message || saveError.message || 'לא ניתן לשמור את ההודעה')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell
      title='הודעה בפתיחת האתר'
      description='ההודעה תופיע למבקרים בפתיחת האתר רק בטווח התאריכים שהוגדר.'
    >
      {loading ? (
        <p className='admin-state is-loading' role='status'>טוען את הגדרות ההודעה...</p>
      ) : (
        <section className='admin-create'>
          <form onSubmit={submit} className='admin-form'>
            <label>כותרת
              <input
                type='text'
                value={notice.title}
                onChange={(event) => updateField('title', event.target.value)}
                maxLength={120}
                required
              />
            </label>
            <label>תוכן ההודעה
              <textarea
                value={notice.message}
                onChange={(event) => updateField('message', event.target.value)}
                maxLength={2000}
                required
              />
            </label>
            <label>תאריך התחלה
              <input
                type='date'
                value={notice.startDate}
                onChange={(event) => updateField('startDate', event.target.value)}
                required
              />
            </label>
            <label>תאריך סיום (כולל)
              <input
                type='date'
                value={notice.endDate}
                min={notice.startDate || undefined}
                onChange={(event) => updateField('endDate', event.target.value)}
                required
              />
            </label>
            <label>מספר טלפון ראשון (לא חובה)
              <input
                type='tel'
                value={notice.contactPhones[0]}
                onChange={(event) => updatePhone(0, event.target.value)}
                maxLength={20}
              />
            </label>
            <label>מספר טלפון שני (לא חובה)
              <input
                type='tel'
                value={notice.contactPhones[1]}
                onChange={(event) => updatePhone(1, event.target.value)}
                maxLength={20}
              />
            </label>
            <label className='admin-notice-enabled'>
              <input
                type='checkbox'
                checked={notice.enabled}
                onChange={(event) => updateField('enabled', event.target.checked)}
              />
              הצג את ההודעה באתר
            </label>
            <button type='submit' disabled={saving}>
              {saving ? 'שומר...' : 'שמור הודעה'}
            </button>
            {error && <p className='error-message' role='alert'>{error}</p>}
            {success && <p className='success-message' role='status'>{success}</p>}
          </form>
        </section>
      )}
    </AdminShell>
  )
}

export default AdminSiteNotice
