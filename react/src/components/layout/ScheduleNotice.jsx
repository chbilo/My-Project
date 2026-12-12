import { useEffect, useRef, useState } from 'react'
import api from '../../api/axios'
import './ScheduleNotice.css'

const getLocalDate = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

const ScheduleNotice = () => {
    const dialogRef = useRef(null)
    const [notice, setNotice] = useState(null)

    useEffect(() => {
        const dialog = dialogRef.current
        let isActive = true
        const loadNotice = async () => {
            try {
                const response = await api.get('site-notice')
                if (!isActive) return

                const notice = response.data
                const today = getLocalDate()
                if (
                    notice?.enabled &&
                    notice.startDate <= today &&
                    today <= notice.endDate
                ) {
                    setNotice(notice)
                    dialog?.showModal()
                }
            } catch (error) {
                console.error('Unable to load the site notice:', error)
            }
        }

        loadNotice()

        return () => {
            isActive = false
            if (dialog?.open) {
                dialog.close()
            }
        }
    }, [])

    return (
        <dialog
            ref={dialogRef}
            className='schedule-notice'
            aria-labelledby='schedule-notice-title'
        >
            <h2 id='schedule-notice-title'>{notice?.title}</h2>
            <p>{notice?.message}</p>
            {notice?.contactPhones?.length > 0 && (
                <>
                    <p>לפרטים נוספים, ניתן להתקשר:</p>
                    <div className='schedule-notice-phones' dir='ltr'>
                        {notice.contactPhones.map((phone) => (
                            <a
                                key={phone}
                                href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                            >
                                {phone}
                            </a>
                        ))}
                    </div>
                </>
            )}
            <form method='dialog'>
                <button type='submit' autoFocus>הבנתי</button>
            </form>
        </dialog>
    )
}

export default ScheduleNotice
