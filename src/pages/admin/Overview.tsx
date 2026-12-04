import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { LedgerEntry, Teacher } from '../../lib/types'
import { Avatar, Card, Empty, KindTag, Stat, fmtPoints, relTime } from '../../components/ui'

type TeacherRow = Teacher & { balance: number; spent: number; lastActivity: string | null }

export default function Overview() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof api.adminOverview>> | null>(null)
  const [teachers, setTeachers] = useState<TeacherRow[]>([])
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [board, setBoard] = useState<Awaited<ReturnType<typeof api.leaderboard>>>([])

  useEffect(() => {
    api.adminOverview().then(setStats)
    api.leaderboard().then(setBoard)
    api.listTeachers().then(async (list) => {
      setTeachers(list)
      const all = await Promise.all(list.map((t) => api.teacherLedger(t.id)))
      setLedger(
        all
          .flat()
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .slice(0, 8),
      )
    })
  }, [])

  const teacherName = (id: string) => teachers.find((t) => t.id === id)?.name ?? '—'
  const teacherHue = (id: string) => teachers.find((t) => t.id === id)?.avatarHue ?? 200

  const maxBalance = Math.max(1, ...board.map((b) => b.balance))

  return (
    <>
      <div className="grid grid-4">
        <Stat
          label="Points outstanding"
          value={stats ? fmtPoints(stats.outstanding) : '—'}
          unit="pts"
          foot="Liability across all teachers"
        />
        <Stat
          label="Earned from coffee"
          value={stats ? fmtPoints(stats.coffeePoints) : '—'}
          unit="pts"
          foot={`${stats?.teachers ?? 0} teachers enrolled`}
        />
        <Stat
          label="Earned from play"
          value={stats ? fmtPoints(stats.totalPoints) : '—'}
          unit="pts"
          foot="Quiz rounds, all time"
        />
        <Stat
          label="Redeemed on courses"
          value={stats ? fmtPoints(stats.redeemed) : '—'}
          unit="pts"
          tone="accent"
          foot={`${stats?.bookings ?? 0} bookings across ${stats?.courses ?? 0} courses`}
        />
      </div>

      <div className="split">
        <Card
          title="Recent activity"
          actions={<span className="tag">{ledger.length} entries</span>}
          flush
        >
          {ledger.length === 0 ? (
            <Empty title="No activity yet" body="Log a coffee sale to start the ledger." />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Teacher</th>
                  <th>Entry</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Points</th>
                  <th style={{ textAlign: 'right' }}>When</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <Avatar name={teacherName(e.teacherId)} hue={teacherHue(e.teacherId)} size={26} />
                        <span className="row-main">{teacherName(e.teacherId)}</span>
                      </div>
                    </td>
                    <td className="muted small">{e.reason}</td>
                    <td>
                      <KindTag kind={e.kind} />
                    </td>
                    <td className={`num ${e.delta > 0 ? 'pos' : 'neg'}`}>
                      {e.delta > 0 ? '+' : ''}
                      {fmtPoints(e.delta)}
                    </td>
                    <td className="num dim small">{relTime(e.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card title="Balance leaderboard">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {board.map((row, i) => (
                <div key={row.teacher.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                    <span className="dim mono" style={{ fontSize: 11, width: 14 }}>{i + 1}</span>
                    <Avatar name={row.teacher.name} hue={row.teacher.avatarHue} size={24} />
                    <span style={{ flex: 1, fontSize: 13 }}>{row.teacher.name}</span>
                    <span className="mono small">{fmtPoints(row.balance)}</span>
                  </div>
                  <div className="bar">
                    <div
                      className="bar-fill"
                      style={{ width: `${(row.balance / maxBalance) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Quick actions">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p className="small muted">
                Points enter the system two ways: at the counter, and from quiz rounds teachers play
                themselves.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="tag tag-amber">Coffee · 1 pt per €1</span>
                <span className="tag tag-purple">Quiz · 10 pts per answer</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
