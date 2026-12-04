import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../lib/api'
import type { Teacher, User } from '../lib/types'

type Toast = { id: number; message: string; kind: 'ok' | 'err' }

type AppState = {
  user: User | null
  teacher: Teacher | null
  balance: number
  loading: boolean
  refresh: () => Promise<void>
  signIn: (email: string) => Promise<User>
  signOut: () => Promise<void>
  toast: (message: string, kind?: 'ok' | 'err') => void
  toasts: Toast[]
  reseed: () => Promise<void>
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [teacher, setTeacher] = useState<Teacher | null>(null)
  const [balance, setBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState<Toast[]>([])

  const refresh = useCallback(async () => {
    const me = await api.me()
    setUser(me?.user ?? null)
    setTeacher(me?.teacher ?? null)
    setBalance(me?.balance ?? 0)
  }, [])

  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [refresh])

  const toast = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const signIn = useCallback(
    async (email: string) => {
      const u = await api.login(email)
      await refresh()
      return u
    },
    [refresh],
  )

  const signOut = useCallback(async () => {
    await api.logout()
    setUser(null)
    setTeacher(null)
    setBalance(0)
  }, [])

  const reseed = useCallback(async () => {
    await api.reseed()
    await refresh()
  }, [refresh])

  const value = useMemo(
    () => ({ user, teacher, balance, loading, refresh, signIn, signOut, toast, toasts, reseed }),
    [user, teacher, balance, loading, refresh, signIn, signOut, toast, toasts, reseed],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}

export function Toasts() {
  const { toasts } = useApp()
  if (!toasts.length) return null
  return (
    <div className="toast-wrap">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {toasts.map((t) => (
          <div key={t.id} className={t.kind === 'err' ? 'toast err' : 'toast'}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  )
}
