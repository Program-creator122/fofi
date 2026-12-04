import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Booking, Course } from '../../lib/types'
import { Card, Empty, fmtDateTime, fmtPoints } from '../../components/ui'

type Row = Booking & { course: Course }

const STATUS: Record<Booking['status'], string> = {
  CONFIRMED: 'tag-blue',
  COMPLETED: 'tag-green',
  CANCELLED: 'tag',
  NO_SHOW: 'tag-red',
}

export default function Mine() {
  const { refresh, toast } = useApp()
  const [rows, setRows] = useState<Row[]>([])
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')

  const load = useCallback(async () => {
    setRows(await api.myBookings())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function cancel(b: Row) {
    try {
      const res = await api.cancelBooking(b.id)
      toast(`Cancelled · ${fmtPoints(res.balance)} pts balance`)
      await Promise.all([load(), refresh()])
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not cancel', 'err')
    }
  }

  const upcoming = rows.filter(
    (r) => r.status === 'CONFIRMED' && new Date(r.scheduledAt) > new Date(),
  )
  const past = rows.filter(
    (r) => r.status !== 'CONFIRMED' || new Date(r.scheduledAt) <= new Date(),
  )
  const visible = tab === 'upcoming' ? upcoming : past

  const canCancel = (b: Row) =>
    b.status === 'CONFIRMED' && (new Date(b.scheduledAt).getTime() - Date.now()) / 36e5 >= 24

  return (
    <Card
      title="My courses"
      flush
      actions={
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            className={tab === 'upcoming' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-ghost'}
            onClick={() => setTab('upcoming')}
          >
            Upcoming ({upcoming.length})
          </button>
          <button
            className={tab === 'past' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-ghost'}
            onClick={() => setTab('past')}
          >
            History ({past.length})
          </button>
        </div>
      }
    >
      {visible.length === 0 ? (
        <Empty
          title={tab === 'upcoming' ? 'Nothing booked yet' : 'No history yet'}
          body={tab === 'upcoming' ? 'Head to the exchange to spend your points on a course.' : undefined}
        />
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Session</th>
              <th>Course</th>
              <th style={{ textAlign: 'right' }}>Paid</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.map((b) => (
              <tr key={b.id}>
                <td className="small">{fmtDateTime(b.scheduledAt)}</td>
                <td>
                  <div className="row-main" style={{ fontSize: 13 }}>{b.course.title}</div>
                  <div className="row-sub">{b.course.subject} · {b.course.durationMin} min</div>
                </td>
                <td className="num">{fmtPoints(b.pointsCost)}</td>
                <td>
                  <span className={`tag ${STATUS[b.status]}`}>
                    {b.status.replace('_', ' ').toLowerCase()}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  {canCancel(b) ? (
                    <button className="btn btn-sm btn-danger" onClick={() => cancel(b)}>
                      Cancel
                    </button>
                  ) : b.status === 'CONFIRMED' ? (
                    <span className="dim tiny">Cancellation closed</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}
