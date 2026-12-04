import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Booking, Course } from '../../lib/types'
import { Card, Empty, fmtDateTime, fmtPoints } from '../../components/ui'

type Row = Booking & { teacherName: string; courseTitle: string }

const STATUS: Record<Booking['status'], string> = {
  CONFIRMED: 'tag-blue',
  COMPLETED: 'tag-green',
  CANCELLED: 'tag',
  NO_SHOW: 'tag-red',
}

export default function Bookings() {
  const { toast } = useApp()
  const [rows, setRows] = useState<Row[]>([])
  const [status, setStatus] = useState<'all' | Booking['status']>('all')

  const load = useCallback(async () => {
    setRows(await api.listBookings())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function set(s: Row, next: Booking['status']) {
    await api.setBookingStatus(s.id, next)
    toast(
      next === 'CANCELLED' || next === 'NO_SHOW'
        ? `${s.pointsCost} pts refunded to ${s.teacherName}`
        : `Booking marked ${next.toLowerCase()}`,
    )
    await load()
  }

  const visible = rows.filter((r) => (status === 'all' ? true : r.status === status))

  return (
    <>
      <Card
        title="Bookings"
        flush
        actions={
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const).map((s) => (
              <button
                key={s}
                className={status === s ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-ghost'}
                onClick={() => setStatus(s)}
              >
                {s === 'all' ? 'All' : s.replace('_', ' ').toLowerCase()}
              </button>
            ))}
          </div>
        }
      >
        {visible.length === 0 ? (
          <Empty title="Nothing here" body="Bookings appear when teachers exchange points for courses." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Scheduled</th>
                <th>Teacher</th>
                <th>Course</th>
                <th style={{ textAlign: 'right' }}>Cost</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((b) => (
                <tr key={b.id}>
                  <td className="small">{fmtDateTime(b.scheduledAt)}</td>
                  <td className="small">{b.teacherName}</td>
                  <td>
                    <div className="row-main" style={{ fontSize: 13 }}>{b.courseTitle}</div>
                    <div className="row-sub">Booked {fmtDateTime(b.createdAt)}</div>
                  </td>
                  <td className="num">{fmtPoints(b.pointsCost)}</td>
                  <td>
                    <span className={`tag ${STATUS[b.status]}`}>
                      {b.status.replace('_', ' ').toLowerCase()}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {b.status === 'CONFIRMED' && (
                        <>
                          <button className="btn btn-sm" onClick={() => set(b, 'COMPLETED')}>
                            Completed
                          </button>
                          <button className="btn btn-sm btn-ghost" onClick={() => set(b, 'NO_SHOW')}>
                            No-show
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => set(b, 'CANCELLED')}>
                            Cancel
                          </button>
                        </>
                      )}
                      {(b.status === 'CANCELLED' || b.status === 'NO_SHOW') && (
                        <button className="btn btn-sm" onClick={() => set(b, 'CONFIRMED')}>
                          Reinstate
                        </button>
                      )}
                      {b.status === 'COMPLETED' && <span className="dim tiny">done</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Refund policy">
        <div className="grid grid-3">
          {[
            ['Cancel or no-show', 'Points returned in full', 'tag-green'],
            ['Reinstate a booking', 'Points deducted again', 'tag-blue'],
            ['Teacher self-cancel', 'Closes 24 h before session', 'tag-amber'],
          ].map(([a, b, cls]) => (
            <div key={a} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className={`tag ${cls}`} style={{ alignSelf: 'flex-start' }}>{a}</span>
              <span className="small muted">{b}</span>
            </div>
          ))}
        </div>
        <p className="small dim" style={{ marginTop: 14 }}>
          Every status change writes a ledger entry rather than editing a balance, so refunds are
          always traceable to the booking that triggered them.
        </p>
      </Card>
    </>
  )
}

export type { Course }
