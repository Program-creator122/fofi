import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { LedgerEntry, Teacher } from '../../lib/types'
import {
  Avatar,
  Card,
  Empty,
  KindTag,
  Modal,
  fmtDateTime,
  fmtPoints,
  relTime,
} from '../../components/ui'

type TeacherRow = Teacher & { balance: number; spent: number; lastActivity: string | null }

export default function Teachers() {
  const { toast } = useApp()
  const [rows, setRows] = useState<TeacherRow[]>([])
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<TeacherRow | null>(null)
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [adjusting, setAdjusting] = useState(false)
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    setRows(await api.listTeachers())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!detail) return
    api.teacherLedger(detail.id).then(setLedger)
  }, [detail])

  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.email.toLowerCase().includes(query.toLowerCase()),
  )

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    try {
      const t = await api.createTeacher(String(data.get('name')), String(data.get('email')))
      toast(`${t.name} added`)
      setCreating(false)
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not add teacher', 'err')
    }
  }

  async function toggle(t: TeacherRow) {
    const next = t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    await api.setTeacherStatus(t.id, next)
    toast(`${t.name} ${next === 'ACTIVE' ? 'reactivated' : 'suspended'}`)
    await load()
    if (detail?.id === t.id) setDetail({ ...detail, status: next })
  }

  async function submitAdjust(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!detail) return
    try {
      const res = await api.adjust(detail.id, Number(delta), reason)
      toast(`Balance now ${fmtPoints(res.balance)} pts`)
      setAdjusting(false)
      setDelta('')
      setReason('')
      await load()
      setLedger(await api.teacherLedger(detail.id))
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Adjustment failed', 'err')
    }
  }

  return (
    <>
      <Card
        title="Teachers"
        flush
        actions={
          <>
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Search name or email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}>
              Add teacher
            </button>
          </>
        }
      >
        {filtered.length === 0 ? (
          <Empty title="No teachers match" body="Try a different search, or add a new teacher." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Balance</th>
                <th style={{ textAlign: 'right' }}>Spent</th>
                <th style={{ textAlign: 'right' }}>Last activity</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={t.name} hue={t.avatarHue} size={30} />
                      <div>
                        <div className="row-main">{t.name}</div>
                        <div className="row-sub">{t.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={t.status === 'ACTIVE' ? 'tag tag-green' : 'tag tag-red'}>
                      <span className="dot" />
                      {t.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="num">{fmtPoints(t.balance)}</td>
                  <td className="num dim">{fmtPoints(t.spent)}</td>
                  <td className="num dim small">{relTime(t.lastActivity)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button className="btn btn-sm" onClick={() => setDetail(t)}>
                        Ledger
                      </button>
                      <button className="btn btn-sm btn-ghost" onClick={() => toggle(t)}>
                        {t.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {creating && (
        <Modal title="Add teacher" onClose={() => setCreating(false)}>
          <form id="create-teacher" onSubmit={create} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="t-name">Full name</label>
              <input id="t-name" name="name" className="input" placeholder="Ana Ruiz" required autoFocus />
            </div>
            <div className="field">
              <label htmlFor="t-email">Email address</label>
              <input id="t-email" name="email" className="input" type="email" placeholder="ana@school.example" required />
              <span className="hint">Used to sign in to the teacher portal.</span>
            </div>
          </form>
          <div className="modal-foot" style={{ padding: 0, marginTop: 16 }}>
            <button className="btn" onClick={() => setCreating(false)} type="button">
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" form="create-teacher">
              Add teacher
            </button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name={detail.name} hue={detail.avatarHue} size={42} />
            <div style={{ flex: 1 }}>
              <div className="row-main">{detail.email}</div>
              <div className="row-sub">Joined {new Date(detail.joinedAt).toLocaleDateString('en-GB')}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="mono" style={{ fontSize: 22 }}>{fmtPoints(detail.balance)}</div>
              <div className="row-sub">points</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-sm" onClick={() => setAdjusting((v) => !v)}>
              {adjusting ? 'Cancel adjustment' : 'Adjust points'}
            </button>
          </div>

          {adjusting && (
            <form onSubmit={submitAdjust} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field">
                <label htmlFor="a-delta">Points (+ credit / − debit)</label>
                <input
                  id="a-delta"
                  className="input"
                  type="number"
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  placeholder="e.g. 50 or -25"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="a-reason">Reason</label>
                <input
                  id="a-reason"
                  className="input"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Goodwill credit"
                  required
                />
              </div>
              <button className="btn btn-primary btn-sm" type="submit">
                Record adjustment
              </button>
            </form>
          )}

          <div>
            <div className="nav-label" style={{ padding: 0, marginBottom: 8 }}>Ledger</div>
            {ledger.length === 0 ? (
              <Empty title="No entries" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 260, overflow: 'auto' }}>
                {ledger.map((e) => (
                  <div
                    key={e.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 0',
                      borderBottom: '1px solid var(--line)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="small">{e.reason}</div>
                      <div className="row-sub">{fmtDateTime(e.createdAt)}</div>
                    </div>
                    <KindTag kind={e.kind} />
                    <div className={`mono small ${e.delta > 0 ? 'pos' : 'neg'}`} style={{ width: 56, textAlign: 'right' }}>
                      {e.delta > 0 ? '+' : ''}
                      {e.delta}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
