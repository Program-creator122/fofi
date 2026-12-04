import { useState } from 'react'
import { AppProvider, Toasts, useApp } from './components/AppProvider'
import { Shell } from './components/Shell'
import type { NavKey } from './components/Shell'
import Login from './pages/Login'
import Overview from './pages/admin/Overview'
import Teachers from './pages/admin/Teachers'
import Sales from './pages/admin/Sales'
import Courses from './pages/admin/Courses'
import Bookings from './pages/admin/Bookings'
import SettingsPage from './pages/admin/Settings'
import Home from './pages/teacher/Home'
import Play from './pages/teacher/Play'
import Catalogue from './pages/teacher/Catalogue'
import Mine from './pages/teacher/Mine'

const ADMIN_TITLES: Record<string, [string, string]> = {
  overview: ['Overview', 'Points issued, redeemed and outstanding'],
  teachers: ['Teachers', 'Everyone in the programme and what they hold'],
  sales: ['Coffee sales', 'Log purchases at the counter and earn points'],
  courses: ['Courses', 'What teachers can exchange their points for'],
  bookings: ['Bookings', 'Sessions booked with points'],
  settings: ['Settings', 'Earning rates and programme limits'],
}

const TEACHER_TITLES: Record<string, [string, string]> = {
  home: ['My balance', 'Points you have earned and where they came from'],
  play: ['Play for points', 'Short quiz rounds that top up your balance'],
  catalogue: ['Exchange for courses', 'Turn your points into a session'],
  mine: ['My courses', 'Sessions you have booked'],
}

function Router() {
  const { user, loading } = useApp()
  const isAdmin = user?.role === 'ADMIN'
  const [page, setPage] = useState<NavKey>('overview')
  const [teacherPage, setTeacherPage] = useState<NavKey>('home')

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <span className="dim small">Loading workspace…</span>
      </div>
    )
  }

  if (!user) {
    return (
      <>
        <Login />
        <Toasts />
      </>
    )
  }

  const active = isAdmin ? page : teacherPage
  const navigate = isAdmin ? setPage : setTeacherPage
  const titles = isAdmin ? ADMIN_TITLES : TEACHER_TITLES
  const [title, subtitle] = titles[active] ?? ['Beanboard', '']

  return (
    <>
      <Shell active={active} onNavigate={navigate} title={title} subtitle={subtitle}>
        {isAdmin ? (
          <>
            {page === 'overview' && <Overview />}
            {page === 'teachers' && <Teachers />}
            {page === 'sales' && <Sales />}
            {page === 'courses' && <Courses />}
            {page === 'bookings' && <Bookings />}
            {page === 'settings' && <SettingsPage />}
          </>
        ) : (
          <>
            {teacherPage === 'home' && <Home onNavigate={setTeacherPage} />}
            {teacherPage === 'play' && <Play />}
            {teacherPage === 'catalogue' && <Catalogue />}
            {teacherPage === 'mine' && <Mine />}
          </>
        )}
      </Shell>
      <Toasts />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  )
}
