import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Chat from '../Chat'
import ScheduleNotice from './ScheduleNotice'

const Layout = () => {
    const { pathname } = useLocation()

    useEffect(() => {
        window.scrollTo(0, 0)
        document.title = 'גמח כלים בית וגן'
    }, [pathname])

    return (
        <>
            <a className='skip-link' href='#main-content'>
                דלג לתוכן הראשי
            </a>
            <Header />
            <ScheduleNotice />
            <div className='home-marquee' aria-label='השאלה לאירועים'>
                <div className='home-marquee-track'>
                    <div className='home-marquee-group'>
                        <span>פרטים קטנים. רגעים גדולים.</span><b>✦</b>
                        <span>כל מה שצריך לשולחן אירוע מושלם</span><b>✦</b>
                        <span>בוחרים. משתמשים. מחזירים.</span><b>✦</b>
                        <span>אירוע יפה, פשוט ונגיש.</span><b>✦</b>
                        <span>פרטים קטנים. רגעים גדולים.</span><b>✦</b>
                        <span>כל מה שצריך לשולחן אירוע מושלם</span><b>✦</b>
                        <span>בוחרים. משתמשים. מחזירים.</span><b>✦</b>
                        <span>אירוע יפה, פשוט ונגיש.</span><b>✦</b>
                    </div>
                    <div className='home-marquee-group' aria-hidden='true'>
                        <span>פרטים קטנים. רגעים גדולים.</span><b>✦</b>
                        <span>כל מה שצריך לשולחן אירוע מושלם</span><b>✦</b>
                        <span>בוחרים. משתמשים. מחזירים.</span><b>✦</b>
                        <span>אירוע יפה, פשוט ונגיש.</span><b>✦</b>
                        <span>פרטים קטנים. רגעים גדולים.</span><b>✦</b>
                        <span>כל מה שצריך לשולחן אירוע מושלם</span><b>✦</b>
                        <span>בוחרים. משתמשים. מחזירים.</span><b>✦</b>
                        <span>אירוע יפה, פשוט ונגיש.</span><b>✦</b>
                    </div>
                </div>
            </div>
            <Outlet />
            <Chat />
            <footer className='site-footer'>
                <span>גמח כלים בית וגן</span>
                <Link to='/terms'>תקנון השאלה</Link>
                <Link to='/accessibility'>הצהרת נגישות</Link>
            </footer>
        </>
    )
}

export default Layout
