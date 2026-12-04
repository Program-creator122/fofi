import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Settings as S } from '../../lib/types'
import { Card } from '../../components/ui'

export default function SettingsPage() {
  const { toast, reseed } = useApp()
  const [s, setS] = useState<S | null>(null)

  useEffect(() => {
    api.getSettings().then(setS)
  }, [])

  async function save(patch: Partial<S>) {
    const next = await api.updateSettings(patch)
    setS(next)
    toast('Settings saved')
  }

  if (!s) return null

  return (
    <div className="split">
      <Card title="Earning rules">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            save({
              pointsPerCurrencyUnit: Number(f.get('rate')),
              minAmountCents: Math.round(Number(f.get('min')) * 100),
              dailyGamePointCap: Number(f.get('cap')),
            })
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div className="field">
            <label htmlFor="rate">Points per €1 spent</label>
            <input id="rate" name="rate" className="input mono" type="number" min="0.1" step="0.1" defaultValue={s.pointsPerCurrencyUnit} />
            <span className="hint">Applies to new sales only — past sales keep their recorded points.</span>
          </div>
          <div className="field">
            <label htmlFor="min">Minimum sale for points (€)</label>
            <input id="min" name="min" className="input mono" type="number" min="0" step="0.5" defaultValue={s.minAmountCents / 100} />
          </div>
          <div className="field">
            <label htmlFor="cap">Daily cap on points earned by playing</label>
            <input id="cap" name="cap" className="input mono" type="number" min="0" step="10" defaultValue={s.dailyGamePointCap} />
            <span className="hint">Stops the quiz from out-earning actual coffee purchases.</span>
          </div>
          <button className="btn btn-primary" type="submit">Save rules</button>
        </form>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card title="Current economics">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              ['Coffee', `1 pt per €1`, 'tag-amber'],
              ['Quiz correct answer', '10 pts', 'tag-purple'],
              ['Perfect round bonus', '+20 pts', 'tag-purple'],
              ['Daily play cap', `${s.dailyGamePointCap} pts`, 'tag'],
              ['Course range', '150 – 400 pts', 'tag-blue'],
            ].map(([a, b, c]) => (
              <div key={a} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="small muted" style={{ flex: 1 }}>{a}</span>
                <span className={`tag ${c}`}>{b}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Demo data">
          <p className="small muted" style={{ marginBottom: 12 }}>
            Everything in this build lives in your browser's local storage. Resetting restores the
            seeded teachers, sales, quiz history and bookings.
          </p>
          <button
            className="btn btn-danger btn-block"
            onClick={async () => {
              await reseed()
              toast('Demo data restored')
              setS(await api.getSettings())
            }}
          >
            Reset all demo data
          </button>
        </Card>
      </div>
    </div>
  )
}
