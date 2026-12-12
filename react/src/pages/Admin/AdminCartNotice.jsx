import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../../contexts/AuthContext'
import api from '../../api/axios'
import AdminShell from './AdminShell'

const AdminCartNotice = () => {
  const { user } = useContext(AuthContext)
  const [notice, setNotice] = useState({ message: '', enabled: false })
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
        const response = await api.get('cart-notice')
        if (isActive) setNotice(response.data)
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

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await api.put('cart-notice', notice)
      setNotice(response.data)
      setSuccess('ההודעה נשמרה בהצלחה')
    } catch (saveError) {
      setError(saveError.response?.data?.message || saveError.message || 'לא ניתן לשמור את ההודעה')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell
      title='הודעה בעמוד העגלה'
      description='ההודעה תופיע מתחת ללוח השנה בעמוד העגלה.'
    >
      {loading ? (
        <p className='admin-state is-loading' role='status'>טוען את הגדרות ההודעה...</p>
      ) : (
        <section className='admin-create'>
          <form onSubmit={submit} className='admin-form'>
            <label>תוכן ההודעה
              <textarea
                value={notice.message}
                onChange={(event) => {
                  setNotice((current) => ({ ...current, message: event.target.value }))
                  setError('')
                  setSuccess('')
                }}
                maxLength={2000}
                required={notice.enabled}
              />
            </label>
            <label className='admin-notice-enabled'>
              <input
                type='checkbox'
                checked={notice.enabled}
                onChange={(event) => {
                  setNotice((current) => ({ ...current, enabled: event.target.checked }))
                  setError('')
                  setSuccess('')
                }}
              />
              הצג את ההודעה בעגלה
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

export default AdminCartNotice
