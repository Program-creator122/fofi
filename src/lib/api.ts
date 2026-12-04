import { load, resetAll, save, seed } from './seed'
import type {
  Booking,
  Course,
  Database,
  GameRound,
  LedgerEntry,
  QuizQuestion,
  Sale,
  Settings,
  Teacher,
  User,
} from './types'

export class ApiError extends Error {
  code: string
  details?: Record<string, unknown>
  status: number
  constructor(code: string, message: string, status: number, details?: Record<string, unknown>) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
  }
}

let db: Database = load()

function persist() {
  save(db)
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

function actor(): User {
  if (!db.session) throw new ApiError('UNAUTHENTICATED', 'Sign in to continue.', 401)
  const u = db.users.find((x) => x.id === db.session!.userId)
  if (!u) throw new ApiError('UNAUTHENTICATED', 'Session expired.', 401)
  return u
}

function requireAdmin(): User {
  const u = actor()
  if (u.role !== 'ADMIN') throw new ApiError('FORBIDDEN', 'Administrator access required.', 403)
  return u
}

function requireTeacher(): { user: User; teacher: Teacher } {
  const u = actor()
  if (u.role !== 'TEACHER' || !u.teacherId)
    throw new ApiError('FORBIDDEN', 'Teacher access required.', 403)
  const teacher = db.teachers.find((t) => t.id === u.teacherId)
  if (!teacher) throw new ApiError('NOT_FOUND', 'Teacher record missing.', 404)
  return { user: u, teacher }
}

export function balanceOf(teacherId: string, d: Database = db): number {
  return d.ledger.filter((e) => e.teacherId === teacherId).reduce((sum, e) => sum + e.delta, 0)
}

function earnedToday(teacherId: string, d: Database = db): number {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return d.ledger
    .filter(
      (e) =>
        e.teacherId === teacherId &&
        e.kind === 'GAME_REWARD' &&
        new Date(e.createdAt).getTime() >= start.getTime(),
    )
    .reduce((s, e) => s + e.delta, 0)
}

const delay = (ms = 140) => new Promise((r) => setTimeout(r, ms))

// ── auth ──────────────────────────────────────────────────────────────

export const api = {
  async me(): Promise<{ user: User; teacher: Teacher | null; balance: number } | null> {
    await delay(60)
    if (!db.session) return null
    const u = db.users.find((x) => x.id === db.session!.userId)
    if (!u) return null
    const teacher = u.teacherId ? db.teachers.find((t) => t.id === u.teacherId) ?? null : null
    return { user: u, teacher, balance: teacher ? balanceOf(teacher.id) : 0 }
  },

  async login(email: string): Promise<User> {
    await delay()
    const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
    if (!u) throw new ApiError('UNAUTHENTICATED', 'No account with that email address.', 401)
    if (u.role === 'TEACHER') {
      const t = db.teachers.find((x) => x.id === u.teacherId)
      if (t?.status === 'SUSPENDED')
        throw new ApiError('FORBIDDEN', 'This account is suspended. Contact the administrator.', 403)
    }
    db.session = { userId: u.id }
    persist()
    return u
  },

  async logout() {
    db.session = null
    persist()
  },

  async listAccounts(): Promise<User[]> {
    await delay(40)
    return db.users
  },

  async reset(): Promise<void> {
    db = resetAll()
  },

  async reseed(): Promise<void> {
    db = seed()
  },

  // ── admin: teachers ─────────────────────────────────────────────────

  async listTeachers(): Promise<(Teacher & { balance: number; spent: number; lastActivity: string | null })[]> {
    await delay()
    requireAdmin()
    return db.teachers.map((t) => {
      const entries = db.ledger.filter((e) => e.teacherId === t.id)
      const last = entries.length
        ? entries.reduce((a, b) => (a.createdAt > b.createdAt ? a : b)).createdAt
        : null
      return {
        ...t,
        balance: balanceOf(t.id),
        spent: db.bookings
          .filter((b) => b.teacherId === t.id && b.status !== 'CANCELLED')
          .reduce((s, b) => s + b.pointsCost, 0),
        lastActivity: last,
      }
    })
  },

  async createTeacher(name: string, email: string): Promise<Teacher> {
    await delay()
    requireAdmin()
    if (!name.trim()) throw new ApiError('VALIDATION_FAILED', 'Name is required.', 400)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      throw new ApiError('VALIDATION_FAILED', 'Enter a valid email address.', 400)
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      throw new ApiError('CONFLICT', 'An account with that email already exists.', 409)
    const teacher: Teacher = {
      id: uid('t'),
      name: name.trim(),
      email: email.trim(),
      status: 'ACTIVE',
      joinedAt: new Date().toISOString(),
      avatarHue: Math.floor(Math.random() * 360),
    }
    db.teachers = [...db.teachers, teacher]
    db.users = [
      ...db.users,
      { id: uid('u'), email: teacher.email, role: 'TEACHER', teacherId: teacher.id, name: teacher.name },
    ]
    persist()
    return teacher
  },

  async setTeacherStatus(id: string, status: Teacher['status']): Promise<Teacher> {
    await delay()
    requireAdmin()
    const t = db.teachers.find((x) => x.id === id)
    if (!t) throw new ApiError('NOT_FOUND', 'Teacher not found.', 404)
    t.status = status
    persist()
    return t
  },

  async teacherLedger(id: string): Promise<LedgerEntry[]> {
    await delay()
    requireAdmin()
    return db.ledger
      .filter((e) => e.teacherId === id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  },

  async adjust(teacherId: string, delta: number, reason: string): Promise<{ entry: LedgerEntry; balance: number }> {
    await delay()
    const admin = requireAdmin()
    if (!Number.isInteger(delta) || delta === 0)
      throw new ApiError('VALIDATION_FAILED', 'Adjustment must be a non-zero whole number.', 400)
    if (!reason.trim()) throw new ApiError('VALIDATION_FAILED', 'A reason is required.', 400)
    const entry: LedgerEntry = {
      id: uid('le'),
      teacherId,
      delta,
      kind: 'ADJUSTMENT',
      reason: reason.trim(),
      refType: 'manual',
      refId: null,
      createdAt: new Date().toISOString(),
      createdBy: admin.id,
    }
    db.ledger = [...db.ledger, entry]
    persist()
    return { entry, balance: balanceOf(teacherId) }
  },

  // ── admin: sales ────────────────────────────────────────────────────

  async logSale(teacherId: string, amountCents: number, note: string): Promise<{ sale: Sale; entry: LedgerEntry; balance: number }> {
    await delay()
    const admin = requireAdmin()
    if (!Number.isInteger(amountCents) || amountCents <= 0)
      throw new ApiError('VALIDATION_FAILED', 'Enter an amount greater than zero.', 400)
    if (amountCents < db.settings.minAmountCents)
      throw new ApiError(
        'VALIDATION_FAILED',
        `Minimum sale for points is ${(db.settings.minAmountCents / 100).toFixed(2)} ${db.settings.currency}.`,
        400,
      )
    const points = Math.floor((amountCents / 100) * db.settings.pointsPerCurrencyUnit)
    const s: Sale = {
      id: uid('s'),
      teacherId,
      amountCents,
      pointsEarned: points,
      note: note.trim() || 'Coffee sale',
      voidedAt: null,
      createdAt: new Date().toISOString(),
    }
    const e: LedgerEntry = {
      id: uid('le'),
      teacherId,
      delta: points,
      kind: 'COFFEE_PURCHASE',
      reason: `Coffee sale · ${s.note}`,
      refType: 'sale',
      refId: s.id,
      createdAt: s.createdAt,
      createdBy: admin.id,
    }
    db.sales = [...db.sales, s]
    db.ledger = [...db.ledger, e]
    persist()
    return { sale: s, entry: e, balance: balanceOf(teacherId) }
  },

  async listSales(): Promise<(Sale & { teacherName: string })[]> {
    await delay()
    requireAdmin()
    return db.sales
      .map((s) => ({ ...s, teacherName: db.teachers.find((t) => t.id === s.teacherId)?.name ?? '—' }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  },

  async voidSale(saleId: string): Promise<{ balance: number }> {
    await delay()
    const admin = requireAdmin()
    const s = db.sales.find((x) => x.id === saleId)
    if (!s) throw new ApiError('NOT_FOUND', 'Sale not found.', 404)
    if (s.voidedAt) throw new ApiError('CONFLICT', 'This sale was already voided.', 409)
    s.voidedAt = new Date().toISOString()
    const refund: LedgerEntry = {
      id: uid('le'),
      teacherId: s.teacherId,
      delta: -s.pointsEarned,
      kind: 'REFUND',
      reason: `Sale voided · ${s.note}`,
      refType: 'sale',
      refId: s.id,
      createdAt: s.voidedAt,
      createdBy: admin.id,
    }
    db.ledger = [...db.ledger, refund]
    persist()
    return { balance: balanceOf(s.teacherId) }
  },

  // ── admin: courses ──────────────────────────────────────────────────

  async listCourses(): Promise<Course[]> {
    await delay()
    return db.courses
  },

  async createCourse(input: Omit<Course, 'id' | 'active' | 'enrolled'>): Promise<Course> {
    await delay()
    requireAdmin()
    if (!input.title.trim()) throw new ApiError('VALIDATION_FAILED', 'Title is required.', 400)
    if (!Number.isInteger(input.pointsCost) || input.pointsCost < 10)
      throw new ApiError('VALIDATION_FAILED', 'Cost must be at least 10 points.', 400)
    const c: Course = { ...input, id: uid('c'), active: true, enrolled: 0 }
    db.courses = [...db.courses, c]
    persist()
    return c
  },

  async updateCourse(id: string, patch: Partial<Course>): Promise<Course> {
    await delay()
    requireAdmin()
    const c = db.courses.find((x) => x.id === id)
    if (!c) throw new ApiError('NOT_FOUND', 'Course not found.', 404)
    Object.assign(c, patch)
    persist()
    return c
  },

  // ── admin: settings ─────────────────────────────────────────────────

  async getSettings(): Promise<Settings> {
    await delay(40)
    return { ...db.settings }
  },

  async updateSettings(patch: Partial<Settings>): Promise<Settings> {
    await delay()
    requireAdmin()
    Object.assign(db.settings, patch)
    persist()
    return { ...db.settings }
  },

  // ── admin: bookings ─────────────────────────────────────────────────

  async listBookings(): Promise<(Booking & { teacherName: string; courseTitle: string })[]> {
    await delay()
    requireAdmin()
    return db.bookings
      .map((b) => ({
        ...b,
        teacherName: db.teachers.find((t) => t.id === b.teacherId)?.name ?? '—',
        courseTitle: db.courses.find((c) => c.id === b.courseId)?.title ?? '—',
      }))
      .sort((a, b) => (a.scheduledAt < b.scheduledAt ? 1 : -1))
  },

  async setBookingStatus(id: string, status: Booking['status']): Promise<void> {
    await delay()
    const admin = requireAdmin()
    const b = db.bookings.find((x) => x.id === id)
    if (!b) throw new ApiError('NOT_FOUND', 'Booking not found.', 404)
    if (b.status === status) return
    const wasLive = b.status === 'CONFIRMED' || b.status === 'COMPLETED'
    const nowLive = status === 'CONFIRMED' || status === 'COMPLETED'
    b.status = status
    if (wasLive && !nowLive) {
      db.ledger = [
        ...db.ledger,
        {
          id: uid('le'),
          teacherId: b.teacherId,
          delta: b.pointsCost,
          kind: 'REFUND',
          reason: 'Booking cancelled · points refunded',
          refType: 'booking',
          refId: b.id,
          createdAt: new Date().toISOString(),
          createdBy: admin.id,
        },
      ]
    } else if (!wasLive && nowLive) {
      db.ledger = [
        ...db.ledger,
        {
          id: uid('le'),
          teacherId: b.teacherId,
          delta: -b.pointsCost,
          kind: 'REDEMPTION',
          reason: 'Booking reinstated · points deducted',
          refType: 'booking',
          refId: b.id,
          createdAt: new Date().toISOString(),
          createdBy: admin.id,
        },
      ]
    }
    persist()
  },

  // ── teacher ─────────────────────────────────────────────────────────

  async myBalance(): Promise<{ balance: number; earnedToday: number; cap: number }> {
    await delay(40)
    const { teacher } = requireTeacher()
    return {
      balance: balanceOf(teacher.id),
      earnedToday: earnedToday(teacher.id),
      cap: db.settings.dailyGamePointCap,
    }
  },

  async myLedger(): Promise<LedgerEntry[]> {
    await delay()
    const { teacher } = requireTeacher()
    return db.ledger
      .filter((e) => e.teacherId === teacher.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  },

  async myCourses(): Promise<(Course & { affordable: boolean })[]> {
    await delay()
    const { teacher } = requireTeacher()
    const bal = balanceOf(teacher.id)
    return db.courses
      .filter((c) => c.active)
      .map((c) => ({ ...c, affordable: bal >= c.pointsCost }))
  },

  async myBookings(): Promise<(Booking & { course: Course })[]> {
    await delay()
    const { teacher } = requireTeacher()
    return db.bookings
      .filter((b) => b.teacherId === teacher.id)
      .map((b) => ({ ...b, course: db.courses.find((c) => c.id === b.courseId)! }))
      .filter((b) => b.course)
      .sort((a, b) => (a.scheduledAt < b.scheduledAt ? 1 : -1))
  },

  async book(courseId: string, scheduledAt: string): Promise<{ booking: Booking; balance: number }> {
    await delay(220)
    const { teacher } = requireTeacher()
    const course = db.courses.find((c) => c.id === courseId)
    if (!course || !course.active) throw new ApiError('NOT_FOUND', 'Course is not available.', 404)

    // Mirrors the server-side advisory lock + balance check in the design doc.
    const balance = balanceOf(teacher.id)
    if (balance < course.pointsCost)
      throw new ApiError(
        'INSUFFICIENT_POINTS',
        `Balance is ${balance}, this course costs ${course.pointsCost}.`,
        422,
        { balance, required: course.pointsCost },
      )
    if (course.enrolled >= course.capacity)
      throw new ApiError('CONFLICT', 'This course is full.', 409)

    const booking: Booking = {
      id: uid('b'),
      teacherId: teacher.id,
      courseId,
      pointsCost: course.pointsCost,
      status: 'CONFIRMED',
      scheduledAt,
      createdAt: new Date().toISOString(),
    }
    db.bookings = [...db.bookings, booking]
    db.courses = db.courses.map((c) => (c.id === courseId ? { ...c, enrolled: c.enrolled + 1 } : c))
    db.ledger = [
      ...db.ledger,
      {
        id: uid('le'),
        teacherId: teacher.id,
        delta: -course.pointsCost,
        kind: 'REDEMPTION',
        reason: course.title,
        refType: 'booking',
        refId: booking.id,
        createdAt: booking.createdAt,
        createdBy: 'u_admin',
      },
    ]
    persist()
    return { booking, balance: balanceOf(teacher.id) }
  },

  async cancelBooking(id: string): Promise<{ balance: number }> {
    await delay()
    const { teacher } = requireTeacher()
    const b = db.bookings.find((x) => x.id === id && x.teacherId === teacher.id)
    if (!b) throw new ApiError('NOT_FOUND', 'Booking not found.', 404)
    if (b.status !== 'CONFIRMED') throw new ApiError('CONFLICT', 'Only confirmed bookings can be cancelled.', 409)
    const hoursOut = (new Date(b.scheduledAt).getTime() - Date.now()) / 36e5
    if (hoursOut < 24)
      throw new ApiError('CONFLICT', 'Cancellations close 24 hours before the session.', 409)
    b.status = 'CANCELLED'
    db.courses = db.courses.map((c) => (c.id === b.courseId ? { ...c, enrolled: Math.max(0, c.enrolled - 1) } : c))
    db.ledger = [
      ...db.ledger,
      {
        id: uid('le'),
        teacherId: teacher.id,
        delta: b.pointsCost,
        kind: 'REFUND',
        reason: 'Booking cancelled · points refunded',
        refType: 'booking',
        refId: b.id,
        createdAt: new Date().toISOString(),
        createdBy: 'u_admin',
      },
    ]
    persist()
    return { balance: balanceOf(teacher.id) }
  },

  // ── games ───────────────────────────────────────────────────────────

  async quizPool(subject?: string): Promise<QuizQuestion[]> {
    await delay(80)
    requireTeacher()
    const pool = subject ? db.questions.filter((q) => q.subject === subject) : db.questions
    return [...pool].sort(() => Math.random() - 0.5)
  },

  async submitGame(kind: GameRound['kind'], correct: number, total: number): Promise<{ points: number; capped: boolean; balance: number; earnedToday: number }> {
    await delay()
    const { teacher } = requireTeacher()
    const base = kind === 'SPEED' ? 8 : 10
    let points = correct * base
    if (correct === total && total > 0) points += 20
    const already = earnedToday(teacher.id)
    const cap = db.settings.dailyGamePointCap
    const allowed = Math.max(0, Math.min(points, cap - already))
    const capped = allowed < points

    const round: GameRound = {
      id: uid('g'),
      teacherId: teacher.id,
      kind,
      pointsEarned: allowed,
      correct,
      total,
      createdAt: new Date().toISOString(),
    }
    db.games = [...db.games, round]
    if (allowed > 0) {
      db.ledger = [
        ...db.ledger,
        {
          id: uid('le'),
          teacherId: teacher.id,
          delta: allowed,
          kind: 'GAME_REWARD',
          reason: `Quiz round · ${correct}/${total} correct${capped ? ' (daily cap reached)' : ''}`,
          refType: 'game',
          refId: round.id,
          createdAt: round.createdAt,
          createdBy: 'system',
        },
      ]
    }
    persist()
    return { points: allowed, capped, balance: balanceOf(teacher.id), earnedToday: already + allowed }
  },

  async myGames(): Promise<GameRound[]> {
    await delay(60)
    const { teacher } = requireTeacher()
    return db.games
      .filter((g) => g.teacherId === teacher.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  },

  // ── shared analytics ────────────────────────────────────────────────

  async adminOverview() {
    await delay()
    requireAdmin()
    const totalPoints = db.ledger.filter((e) => e.kind === 'GAME_REWARD').reduce((s, e) => s + e.delta, 0)
    const coffeePoints = db.ledger.filter((e) => e.kind === 'COFFEE_PURCHASE').reduce((s, e) => s + e.delta, 0)
    const redeemed = -db.ledger.filter((e) => e.kind === 'REDEMPTION').reduce((s, e) => s + e.delta, 0)
    return {
      teachers: db.teachers.length,
      outstanding: db.teachers.reduce((s, t) => s + balanceOf(t.id), 0),
      totalPoints,
      coffeePoints,
      redeemed,
      bookings: db.bookings.length,
      courses: db.courses.filter((c) => c.active).length,
    }
  },

  async leaderboard(): Promise<{ teacher: Teacher; balance: number; games: number }[]> {
    await delay()
    return db.teachers
      .map((t) => ({
        teacher: t,
        balance: balanceOf(t.id),
        games: db.games.filter((g) => g.teacherId === t.id).length,
      }))
      .sort((a, b) => b.balance - a.balance)
  },
}

export type Api = typeof api
