import type { ReactNode } from 'react'
import { useApp } from './AppProvider'
import { Avatar } from './ui'
import {
  IconBook,
  IconCup,
  IconGame,
  IconGear,
  IconHome,
  IconTicket,
  IconUsers,
} from './icons'

export type NavKey =
  | 'overview'
  | 'teachers'
  | 'sales'
  | 'courses'
  | 'bookings'
  | 'settings'
  | 'home'
  | 'play'
  | 'catalogue'
  | 'mine'

const ADMIN_NAV: { key: NavKey; label: string; icon: ReactNode }[] = [
  { key: 'overview', label: 'Overview', icon: <IconHome /> },
  { key: 'teachers', label: 'Teachers', icon: <IconUsers /> },
  { key: 'sales', label: 'Coffee sales', icon: <IconCup /> },
  { key: 'courses', label: 'Courses', icon: <IconBook /> },
  { key: 'bookings', label: 'Bookings', icon: <IconTicket /> },
  { key: 'settings', label: 'Settings', icon: <IconGear /> },
]

const TEACHER_NAV: { key: NavKey; label: string; icon: ReactNode }[] = [
  { key: 'home', label: 'My balance', icon: <IconHome /> },
  { key: 'play', label: 'Play for points', icon: <IconGame /> },
  { key: 'catalogue', label: 'Exchange for courses', icon: <IconBook /> },
  { key: 'mine', label: 'My courses', icon: <IconTicket /> },
]

export function Shell({
  active,
  onNavigate,
  title,
  subtitle,
  actions,
  children,
}: {
  active: NavKey
  onNavigate: (k: NavKey) => void
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const { user, teacher, signOut, reseed, toast } = useApp()
  const isAdmin = user?.role === 'ADMIN'
  const nav = isAdmin ? ADMIN_NAV : TEACHER_NAV

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">BB</div>
          <div>
            <div className="brand-name">Beanboard</div>
            <div className="brand-sub">{isAdmin ? 'Admin' : 'Teacher'}</div>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-label">{isAdmin ? 'Manage' : 'Earn & spend'}</div>
          {nav.map((item) => (
            <button
              key={item.key}
              className={active === item.key ? 'nav-item active' : 'nav-item'}
              onClick={() => onNavigate(item.key)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await reseed()
              toast('Demo data restored')
              onNavigate(isAdmin ? 'overview' : 'home')
            }}
          >
            Reset demo data
          </button>
          <div className="who">
            <Avatar
              name={teacher?.name ?? user?.name ?? 'Admin'}
              hue={teacher?.avatarHue ?? 250}
              size={30}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="who-name">{teacher?.name ?? user?.name}</div>
              <div className="who-role">{isAdmin ? 'Administrator' : 'Teacher'}</div>
            </div>
          </div>
          <button className="btn btn-sm" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{title}</h1>
            {subtitle && <div className="topbar-sub">{subtitle}</div>}
          </div>
          {actions}
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  )
}
