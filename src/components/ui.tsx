import type { ReactNode } from 'react'
import { useEffect } from 'react'

export function Card({
  title,
  actions,
  children,
  flush,
  style,
}: {
  title?: ReactNode
  actions?: ReactNode
  children: ReactNode
  flush?: boolean
  style?: React.CSSProperties
}) {
  return (
    <section className="card" style={style}>
      {(title || actions) && (
        <div className="card-head">
          {typeof title === 'string' ? <h2>{title}</h2> : title}
          {actions}
        </div>
      )}
      <div className={flush ? 'card-body flush' : 'card-body'}>{children}</div>
    </section>
  )
}

export function Stat({
  label,
  value,
  unit,
  foot,
  tone,
}: {
  label: string
  value: ReactNode
  unit?: string
  foot?: ReactNode
  tone?: 'accent' | 'amber' | 'red'
}) {
  const color = tone === 'accent' ? 'var(--accent)' : tone === 'amber' ? 'var(--amber)' : tone === 'red' ? 'var(--red)' : undefined
  return (
    <div className="card stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      {foot && <div className="stat-foot">{foot}</div>}
    </div>
  )
}

export function Avatar({ name, hue, size = 30 }: { name: string; hue: number; size?: number }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `hsl(${hue} 34% 42%)`,
      }}
    >
      {initials}
    </div>
  )
}

export function Modal({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {body && <div>{body}</div>}
    </div>
  )
}

export function Progress({ value, max, amber }: { value: number; max: number; amber?: boolean }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100))
  return (
    <div className="bar">
      <div className={amber ? 'bar-fill amber' : 'bar-fill'} style={{ width: `${pct}%` }} />
    </div>
  )
}

const KIND_LABEL: Record<string, string> = {
  COFFEE_PURCHASE: 'Coffee',
  GAME_REWARD: 'Play',
  REDEMPTION: 'Course',
  REFUND: 'Refund',
  ADJUSTMENT: 'Adjust',
}

const KIND_CLASS: Record<string, string> = {
  COFFEE_PURCHASE: 'tag-amber',
  GAME_REWARD: 'tag-purple',
  REDEMPTION: 'tag-blue',
  REFUND: 'tag-green',
  ADJUSTMENT: 'tag',
}

export function KindTag({ kind }: { kind: string }) {
  return <span className={`tag ${KIND_CLASS[kind] ?? ''}`}>{KIND_LABEL[kind] ?? kind}</span>
}

export function fmtPoints(n: number) {
  return n.toLocaleString('en-US')
}

export function fmtMoney(cents: number) {
  return `€${(cents / 100).toFixed(2)}`
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function relTime(iso: string | null) {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const day = 864e5
  if (diff < 36e5) return `${Math.max(1, Math.round(diff / 6e4))} min ago`
  if (diff < day) return `${Math.round(diff / 36e5)} h ago`
  if (diff < 7 * day) return `${Math.round(diff / day)} d ago`
  return fmtDate(iso)
}
