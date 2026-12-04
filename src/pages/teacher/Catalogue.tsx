import { useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Course } from '../../lib/types'
import { Card, Empty, Modal, fmtDateTime, fmtPoints } from '../../components/ui'

const LEVEL_TAG: Record<Course['level'], string> = {
  Beginner: 'tag-green',
  Intermediate: 'tag-blue',
  Advanced: 'tag-purple',
}

function nextSlots(): string[] {
  const slots: string[] = []
  const d = new Date()
  d.setDate(d.getDate() + 2)
  for (let i = 0; i < 6; i++) {
    const s = new Date(d)
    s.setDate(d.getDate() + i * 2)
    s.setHours(i % 2 === 0 ? 17 : 10, 0, 0, 0)
    slots.push(s.toISOString())
  }
  return slots
}

export default function Catalogue() {
  const { balance, refresh, toast } = useApp()
  const [courses, setCourses] = useState<(Course & { affordable: boolean })[]>([])
  const [subject, setSubject] = useState('All')
  const [target, setTarget] = useState<(Course & { affordable: boolean }) | null>(null)
  const [slot, setSlot] = useState('')
  const [busy, setBusy] = useState(false)
  const [slots] = useState(nextSlots)

  async function load() {
    setCourses(await api.myCourses())
  }

  useEffect(() => {
    load()
  }, [])

  async function book() {
    if (!target) return
    setBusy(true)
    try {
      const res = await api.book(target.id, slot || slots[0])
      toast(`Booked ${target.title} · balance ${fmtPoints(res.balance)} pts`)
      setTarget(null)
      await Promise.all([load(), refresh()])
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not book', 'err')
    } finally {
      setBusy(false)
    }
  }

  const subjects = ['All', ...Array.from(new Set(courses.map((c) => c.subject)))]
  const visible = courses.filter((c) => (subject === 'All' ? true : c.subject === subject))
  const canAfford = courses.filter((c) => c.affordable).length

  return (
    <>
      <div className="grid grid-3">
        <div className="card stat">
          <div className="stat-label">Your balance</div>
          <div className="stat-value">{fmtPoints(balance)}<span className="unit">pts</span></div>
        </div>
        <div className="card stat">
          <div className="stat-label">Courses you can book now</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{canAfford}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Average cost</div>
          <div className="stat-value">
            {courses.length ? Math.round(courses.reduce((s, c) => s + c.pointsCost, 0) / courses.length) : 0}
            <span className="unit">pts</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {subjects.map((s) => (
          <button
            key={s}
            className={subject === s ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-ghost'}
            onClick={() => setSubject(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Card>
          <Empty title="No courses in this subject" />
        </Card>
      ) : (
        <div className="grid grid-3">
          {visible.map((c) => {
            const full = c.enrolled >= c.capacity
            const short = c.pointsCost - balance
            return (
              <div key={c.id} className="course">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`tag ${LEVEL_TAG[c.level]}`}>{c.level}</span>
                  <span className="tag">{c.subject}</span>
                  <span style={{ marginLeft: 'auto' }} className="dim tiny">{c.durationMin} min</span>
                </div>

                <div>
                  <h3 style={{ fontSize: 16, letterSpacing: '-0.015em' }}>{c.title}</h3>
                  <p className="small muted" style={{ marginTop: 4 }}>{c.description}</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
                  <div>
                    <div className="row-sub">Cost</div>
                    <div className="course-cost">
                      {fmtPoints(c.pointsCost)}
                      <span className="unit">pts</span>
                    </div>
                  </div>
                  <div>
                    <div className="row-sub">Seats</div>
                    <div className="mono small">{c.capacity - c.enrolled} left</div>
                  </div>
                </div>

                {!c.affordable && !full && (
                  <div className="tiny dim">{fmtPoints(short)} points short</div>
                )}
                {full && <div className="tag tag-amber" style={{ alignSelf: 'flex-start' }}>Full</div>}

                <button
                  className={c.affordable && !full ? 'btn btn-accent btn-block' : 'btn btn-block'}
                  disabled={!c.affordable || full}
                  onClick={() => {
                    setTarget(c)
                    setSlot(slots[0])
                  }}
                >
                  {full ? 'Full' : c.affordable ? 'Exchange points' : 'Not enough points'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {target && (
        <Modal title={`Book ${target.title}`} onClose={() => setTarget(null)}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 14,
              borderRadius: 8,
              background: 'var(--surface-2)',
              border: '1px solid var(--line)',
            }}
          >
            <div>
              <div className="row-sub">Cost</div>
              <div className="mono" style={{ fontSize: 18 }}>−{fmtPoints(target.pointsCost)} pts</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="row-sub">Balance after</div>
              <div className="mono" style={{ fontSize: 18 }}>{fmtPoints(balance - target.pointsCost)} pts</div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="slot">Session time</label>
            <select id="slot" className="select" value={slot} onChange={(e) => setSlot(e.target.value)}>
              {slots.map((s) => (
                <option key={s} value={s}>{fmtDateTime(s)}</option>
              ))}
            </select>
            <span className="hint">Free cancellation up to 24 hours before the session.</span>
          </div>

          <div className="modal-foot" style={{ padding: 0, marginTop: 4 }}>
            <button className="btn" onClick={() => setTarget(null)} type="button">Cancel</button>
            <button className="btn btn-accent" onClick={book} disabled={busy}>
              {busy ? 'Booking…' : 'Confirm exchange'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
