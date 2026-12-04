import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { Booking, Course, LedgerEntry } from '../../lib/types'
import {
  Card,
  Empty,
  KindTag,
  Progress,
  fmtDateTime,
  fmtPoints,
  relTime,
} from '../../components/ui'
import type { NavKey } from '../../components/Shell'

export default function Home({ onNavigate }: { onNavigate: (k: NavKey) => void }) {
  const [bal, setBal] = useState<{ balance: number; earnedToday: number; cap: number } | null>(null)
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [courses, setCourses] = useState<(Course & { affordable: boolean })[]>([])
  const [bookings, setBookings] = useState<(Booking & { course: Course })[]>([])

  useEffect(() => {
    api.myBalance().then(setBal)
    api.myLedger().then(setLedger)
    api.myCourses().then(setCourses)
    api.myBookings().then(setBookings)
  }, [])

  const nextUp = bookings
    .filter((b) => b.status === 'CONFIRMED' && new Date(b.scheduledAt) > new Date())
    .sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : 1))[0]

  const affordable = courses.filter((c) => c.affordable && c.enrolled < c.capacity)
  const cheapest = [...courses].sort((a, b) => a.pointsCost - b.pointsCost)[0]
  const gap = bal && cheapest ? Math.max(0, cheapest.pointsCost - bal.balance) : 0

  const earnedCoffee = ledger.filter((e) => e.kind === 'COFFEE_PURCHASE').reduce((s, e) => s + e.delta, 0)
  const earnedPlay = ledger.filter((e) => e.kind === 'GAME_REWARD').reduce((s, e) => s + e.delta, 0)

  return (
    <>
      <div className="hero">
        <div>
          <div className="hero-label">Your balance</div>
          <div className="hero-value">
            {fmtPoints(bal?.balance ?? 0)}
            <span className="unit">points</span>
          </div>
          <div style={{ marginTop: 10, fontSize: 13, color: 'rgba(255,255,255,0.62)' }}>
            {gap > 0
              ? `${fmtPoints(gap)} more points unlocks ${cheapest?.title}`
              : `You can book ${affordable.length} course${affordable.length === 1 ? '' : 's'} right now`}
          </div>
        </div>
        <div className="hero-side">
          <div>
            <div className="hero-metric-label">From coffee</div>
            <div className="hero-metric-value">{fmtPoints(earnedCoffee)}</div>
          </div>
          <div>
            <div className="hero-metric-label">From playing</div>
            <div className="hero-metric-value">{fmtPoints(earnedPlay)}</div>
          </div>
          <div>
            <div className="hero-metric-label">Played today</div>
            <div className="hero-metric-value">
              {bal?.earnedToday ?? 0}
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}> / {bal?.cap ?? 0}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="split">
        <Card title="Next session">
          {nextUp ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 12,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'grid',
                  placeItems: 'center',
                  flex: 'none',
                }}
              >
                <div style={{ textAlign: 'center', lineHeight: 1.1 }}>
                  <div style={{ fontSize: 17, fontWeight: 500 }}>
                    {new Date(nextUp.scheduledAt).getDate()}
                  </div>
                  <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {new Date(nextUp.scheduledAt).toLocaleDateString('en-GB', { month: 'short' })}
                  </div>
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div className="row-main">{nextUp.course.title}</div>
                <div className="row-sub">
                  {fmtDateTime(nextUp.scheduledAt)} · {nextUp.course.durationMin} min · {nextUp.course.subject}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => onNavigate('mine')}>
                Manage
              </button>
            </div>
          ) : (
            <Empty title="Nothing booked" body="Exchange your points for a course to fill this slot." />
          )}
        </Card>

        <Card title="Today's play allowance">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="small muted">Points earned by playing today</span>
              <span className="mono">{bal?.earnedToday ?? 0} / {bal?.cap ?? 0}</span>
            </div>
            <Progress value={bal?.earnedToday ?? 0} max={bal?.cap ?? 1} amber />
            <p className="tiny dim">
              Resets at midnight. Coffee purchases are not affected by this cap.
            </p>
            <button className="btn btn-accent btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onNavigate('play')}>
              Play a round
            </button>
          </div>
        </Card>
      </div>

      <Card
        title="Ledger"
        flush
        actions={
          <button className="btn btn-sm btn-ghost" onClick={() => onNavigate('catalogue')}>
            Exchange points →
          </button>
        }
      >
        {ledger.length === 0 ? (
          <Empty title="No entries yet" body="Buy a coffee or play a round to earn your first points." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Entry</th>
                <th>Type</th>
                <th style={{ textAlign: 'right' }}>Points</th>
                <th style={{ textAlign: 'right' }}>When</th>
              </tr>
            </thead>
            <tbody>
              {ledger.slice(0, 10).map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="row-main" style={{ fontSize: 13 }}>{e.reason}</div>
                  </td>
                  <td><KindTag kind={e.kind} /></td>
                  <td className={`num ${e.delta > 0 ? 'pos' : 'neg'}`}>
                    {e.delta > 0 ? '+' : ''}{fmtPoints(e.delta)}
                  </td>
                  <td className="num dim small">{relTime(e.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
