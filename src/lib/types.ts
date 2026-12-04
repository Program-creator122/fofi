export type Role = 'ADMIN' | 'TEACHER'

export type TeacherStatus = 'ACTIVE' | 'SUSPENDED'

export type LedgerKind =
  | 'COFFEE_PURCHASE'
  | 'GAME_REWARD'
  | 'REDEMPTION'
  | 'REFUND'
  | 'ADJUSTMENT'

export type BookingStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'

export type GameKind = 'QUIZ' | 'MATCH' | 'SPEED'

export interface User {
  id: string
  email: string
  role: Role
  teacherId: string | null
  name: string
}

export interface Teacher {
  id: string
  name: string
  email: string
  status: TeacherStatus
  joinedAt: string
  avatarHue: number
}

export interface LedgerEntry {
  id: string
  teacherId: string
  delta: number
  kind: LedgerKind
  reason: string
  refType: 'sale' | 'game' | 'booking' | 'manual' | null
  refId: string | null
  createdAt: string
  createdBy: string
}

export interface Sale {
  id: string
  teacherId: string
  amountCents: number
  pointsEarned: number
  note: string
  voidedAt: string | null
  createdAt: string
}

export interface Course {
  id: string
  title: string
  subject: string
  description: string
  pointsCost: number
  durationMin: number
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  active: boolean
  enrolled: number
  capacity: number
}

export interface Booking {
  id: string
  teacherId: string
  courseId: string
  pointsCost: number
  status: BookingStatus
  scheduledAt: string
  createdAt: string
}

export interface GameRound {
  id: string
  teacherId: string
  kind: GameKind
  pointsEarned: number
  correct: number
  total: number
  createdAt: string
}

export interface QuizQuestion {
  id: string
  subject: string
  prompt: string
  options: string[]
  answerIndex: number
}

export interface Settings {
  pointsPerCurrencyUnit: number
  minAmountCents: number
  currency: string
  dailyGamePointCap: number
}

export interface Database {
  users: User[]
  teachers: Teacher[]
  ledger: LedgerEntry[]
  sales: Sale[]
  courses: Course[]
  bookings: Booking[]
  games: GameRound[]
  questions: QuizQuestion[]
  settings: Settings
  session: { userId: string } | null
}

export interface Paged<T> {
  data: T[]
  nextCursor: string | null
}
