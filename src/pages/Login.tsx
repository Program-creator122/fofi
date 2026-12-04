import { useState } from 'react'
import { useApp } from '../components/AppProvider'
import { api, ApiError } from '../lib/api'
import type { User } from '../lib/types'

export default function Login() {
  const { signIn, toast } = useApp()
  const [email, setEmail] = useState('admin@beanboard.example')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<User[] | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const u = await signIn(email)
      toast(`Signed in as ${u.name}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  async function quick(u: User) {
    setEmail(u.email)
    setBusy(true)
    try {
      await signIn(u.email)
      toast(`Signed in as ${u.name}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  async function showAccounts() {
    setAccounts(await api.listAccounts())
  }

  return (
    <div className="login">
      <div className="login-art">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="brand-mark"
            style={{ background: '#fff', color: 'var(--ink)', width: 32, height: 32 }}
          >
            BB
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Beanboard</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Points programme
            </div>
          </div>
        </div>

        <div>
          <h1>Drink coffee. Play a round. Take a course.</h1>
          <p>
            Every coffee you buy at the counter earns points. Every quiz round earns more. Spend
            both on lessons — no cash involved.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 28 }}>
          {[
            ['1 point', 'per €1 spent'],
            ['10 pts', 'per correct answer'],
            ['150–400', 'points per course'],
          ].map(([a, b]) => (
            <div key={a}>
              <div style={{ fontSize: 17, fontWeight: 500, letterSpacing: '-0.02em' }}>{a}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>{b}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <div>
            <h2 style={{ fontSize: 20 }}>Sign in</h2>
            <p className="muted small" style={{ marginTop: 4 }}>
              Demo workspace — pick an account below or type an email.
            </p>
          </div>

          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
            {error && <span className="hint" style={{ color: 'var(--red)' }}>{error}</span>}
          </div>

          <button className="btn btn-primary btn-block" disabled={busy} type="submit">
            {busy ? 'Signing in…' : 'Continue'}
          </button>

          {accounts === null ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={showAccounts}>
              Show demo accounts
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="nav-label" style={{ padding: 0 }}>Demo accounts</div>
              {accounts.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className="account-chip"
                  onClick={() => quick(u)}
                  disabled={busy}
                >
                  <span className={`tag ${u.role === 'ADMIN' ? 'tag-purple' : 'tag-green'}`}>
                    {u.role === 'ADMIN' ? 'Admin' : 'Teacher'}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="row-main" style={{ fontSize: 13, display: 'block' }}>{u.name}</span>
                    <span className="row-sub">{u.email}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
