import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Sale, Teacher } from '../../lib/types'
import { Avatar, Card, Empty, fmtDateTime, fmtMoney, fmtPoints } from '../../components/ui'

type SaleRow = Sale & { teacherName: string }

export default function Sales() {
  const { toast } = useApp()
  const [teachers, setTeachers] = useState<(Teacher & { balance: number })[]>([])
  const [sales, setSales] = useState<SaleRow[]>([])
  const [teacherId, setTeacherId] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('')

  const load = useCallback(async () => {
    const [t, s] = await Promise.all([api.listTeachers(), api.listSales()])
    setTeachers(t)
    setSales(s)
    if (!teacherId && t.length) setTeacherId(t[0].id)
  }, [teacherId])

  useEffect(() => {
    load()
  }, [load])

  const cents = Math.round(Number(amount || 0) * 100)
  const preview = cents > 0 ? Math.floor(cents / 100) : 0
  const selected = teachers.find((t) => t.id === teacherId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.logSale(teacherId, cents, note)
      toast(`+${res.sale.pointsEarned} pts · ${selected?.name} now at ${fmtPoints(res.balance)}`)
      setAmount('')
      setNote('')
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not log sale', 'err')
    } finally {
      setBusy(false)
    }
  }

  async function voidSale(id: string) {
    try {
      await api.voidSale(id)
      toast('Sale voided — points reversed')
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not void sale', 'err')
    }
  }

  const visible = sales.filter((s) =>
    filter ? s.teacherName.toLowerCase().includes(filter.toLowerCase()) || s.note.toLowerCase().includes(filter.toLowerCase()) : true,
  )

  return (
    <>
      <div className="split">
        <Card title="Log a coffee sale" >
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="s-teacher">Teacher</label>
              <select
                id="s-teacher"
                className="select"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                required
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {fmtPoints(t.balance)} pts
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="s-amount">Amount</label>
                <div style={{ position: 'relative' }}>
                  <span
                    className="dim"
                    style={{ position: 'absolute', left: 11, top: 8, fontSize: 14, pointerEvents: 'none' }}
                  >
                    €
                  </span>
                  <input
                    id="s-amount"
                    className="input mono"
                    style={{ paddingLeft: 24 }}
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="4.50"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label>Points earned</label>
                <div
                  className="input mono"
                  style={{ background: 'var(--surface-2)', color: preview ? 'var(--accent)' : 'var(--ink-3)' }}
                >
                  {preview ? `+${preview}` : '—'}
                </div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="s-note">Note</label>
              <input
                id="s-note"
                className="input"
                placeholder="Flat white ×2"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <span className="hint">Shown on the teacher's ledger and your reports.</span>
            </div>

            <button className="btn btn-primary" disabled={busy || !teacherId}>
              {busy ? 'Recording…' : 'Record sale'}
            </button>
          </form>
        </Card>

        <Card title="How earning works">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span className="mono" style={{ fontSize: 30 }}>1</span>
              <span className="small muted">point per €1 spent, rounded down</span>
            </div>
            <div className="bar" style={{ height: 1, background: 'var(--line)' }} />
            <p className="small muted">
              Sales under €1.00 earn nothing. Voiding a sale writes a reversing entry — the original
              stays in the ledger so the history remains auditable.
            </p>
            {selected && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 12,
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                }}
              >
                <Avatar name={selected.name} hue={selected.avatarHue} size={32} />
                <div style={{ flex: 1 }}>
                  <div className="row-main" style={{ fontSize: 13 }}>{selected.name}</div>
                  <div className="row-sub">Current balance</div>
                </div>
                <div className="mono" style={{ fontSize: 18 }}>{fmtPoints(selected.balance)}</div>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card
        title="Sales history"
        flush
        actions={
          <input
            className="input"
            style={{ width: 220 }}
            placeholder="Filter by teacher or note"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        }
      >
        {visible.length === 0 ? (
          <Empty title="No sales recorded" />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Teacher</th>
                <th>Note</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'right' }}>Points</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => {
                const t = teachers.find((x) => x.id === s.teacherId)
                return (
                  <tr key={s.id} style={s.voidedAt ? { opacity: 0.5 } : undefined}>
                    <td className="dim small">{fmtDateTime(s.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Avatar name={s.teacherName} hue={t?.avatarHue ?? 200} size={24} />
                        <span className="small">{s.teacherName}</span>
                      </div>
                    </td>
                    <td className="muted small">
                      {s.note}
                      {s.voidedAt && <span className="tag tag-red" style={{ marginLeft: 8 }}>Voided</span>}
                    </td>
                    <td className="num">{fmtMoney(s.amountCents)}</td>
                    <td className="num pos">+{fmtPoints(s.pointsEarned)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {!s.voidedAt && (
                        <button className="btn btn-sm btn-ghost" onClick={() => voidSale(s.id)}>
                          Void
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
