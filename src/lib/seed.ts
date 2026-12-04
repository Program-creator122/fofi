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

const KEY = 'beanboard.db.v1'

const iso = (daysAgo: number, hour = 9) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

const uid = (prefix: string, n: number) => `${prefix}_${String(n).padStart(4, '0')}`

const questions: QuizQuestion[] = [
  { id: 'q1', subject: 'English', prompt: 'Which sentence uses the past perfect correctly?', options: ['She has went home.', 'She had gone home before I arrived.', 'She gone home already.', 'She was going home tomorrow.'], answerIndex: 1 },
  { id: 'q2', subject: 'English', prompt: 'Choose the synonym of "meticulous".', options: ['Careless', 'Thorough', 'Rapid', 'Hesitant'], answerIndex: 1 },
  { id: 'q3', subject: 'Math', prompt: 'What is 15% of 240?', options: ['24', '30', '36', '48'], answerIndex: 2 },
  { id: 'q4', subject: 'Math', prompt: 'If 3x + 7 = 22, what is x?', options: ['3', '5', '7', '15'], answerIndex: 1 },
  { id: 'q5', subject: 'Science', prompt: 'Which organelle produces ATP?', options: ['Ribosome', 'Nucleus', 'Mitochondrion', 'Golgi body'], answerIndex: 2 },
  { id: 'q6', subject: 'Science', prompt: 'Water boils at what temperature at sea level?', options: ['90 °C', '95 °C', '100 °C', '110 °C'], answerIndex: 2 },
  { id: 'q7', subject: 'History', prompt: 'The printing press was developed in which century?', options: ['13th', '14th', '15th', '16th'], answerIndex: 2 },
  { id: 'q8', subject: 'English', prompt: '"Their", "there" and "they\'re" are examples of…', options: ['Synonyms', 'Homophones', 'Antonyms', 'Prefixes'], answerIndex: 1 },
  { id: 'q9', subject: 'Math', prompt: 'A circle has radius 5. Its area is closest to…', options: ['31', '63', '79', '157'], answerIndex: 2 },
  { id: 'q10', subject: 'Science', prompt: 'Which gas do plants absorb during photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], answerIndex: 2 },
  { id: 'q11', subject: 'History', prompt: 'The Berlin Wall fell in which year?', options: ['1985', '1989', '1991', '1993'], answerIndex: 1 },
  { id: 'q12', subject: 'English', prompt: 'Identify the adverb: "He spoke remarkably clearly."', options: ['He', 'spoke', 'remarkably', 'clearly'], answerIndex: 2 },
]

const courses: Course[] = [
  { id: 'c_001', title: 'Conversation Lab', subject: 'English', description: 'Small-group speaking practice with live correction and a recording you keep.', pointsCost: 200, durationMin: 60, level: 'Intermediate', active: true, enrolled: 6, capacity: 8 },
  { id: 'c_002', title: 'Algebra Foundations', subject: 'Math', description: 'Linear equations, factoring and word problems, rebuilt from the ground up.', pointsCost: 300, durationMin: 90, level: 'Beginner', active: true, enrolled: 11, capacity: 12 },
  { id: 'c_003', title: 'Essay Structure Studio', subject: 'English', description: 'Thesis to conclusion in five moves. Bring a draft you are unhappy with.', pointsCost: 250, durationMin: 75, level: 'Advanced', active: true, enrolled: 4, capacity: 6 },
  { id: 'c_004', title: 'Lab Skills Intensive', subject: 'Science', description: 'Microscopy, titration and safe handling. Lab coat provided.', pointsCost: 350, durationMin: 120, level: 'Intermediate', active: true, enrolled: 5, capacity: 10 },
  { id: 'c_005', title: 'Exam Technique Clinic', subject: 'Cross-subject', description: 'Timing, question triage and how to lose fewer marks on what you already know.', pointsCost: 150, durationMin: 45, level: 'Beginner', active: true, enrolled: 9, capacity: 14 },
  { id: 'c_006', title: 'Data Literacy Basics', subject: 'Math', description: 'Reading charts critically, averages that mislead, and when a percentage hides the story.', pointsCost: 400, durationMin: 90, level: 'Intermediate', active: true, enrolled: 3, capacity: 8 },
]

const teachers: Teacher[] = [
  { id: 't_001', name: 'Ana Ruiz', email: 'ana@school.example', status: 'ACTIVE', joinedAt: iso(120), avatarHue: 168 },
  { id: 't_002', name: 'Mert Kaya', email: 'mert@school.example', status: 'ACTIVE', joinedAt: iso(95), avatarHue: 268 },
  { id: 't_003', name: 'Lena Fischer', email: 'lena@school.example', status: 'ACTIVE', joinedAt: iso(60), avatarHue: 24 },
  { id: 't_004', name: 'Tomás Oliveira', email: 'tomas@school.example', status: 'ACTIVE', joinedAt: iso(30), avatarHue: 210 },
  { id: 't_005', name: 'Priya Nair', email: 'priya@school.example', status: 'SUSPENDED', joinedAt: iso(18), avatarHue: 340 },
]

const users: User[] = [
  { id: 'u_admin', email: 'admin@beanboard.example', role: 'ADMIN', teacherId: null, name: 'You (Administrator)' },
  ...teachers.map((t, i) => ({
    id: `u_${i + 1}`,
    email: t.email,
    role: 'TEACHER' as const,
    teacherId: t.id,
    name: t.name,
  })),
]

const settings: Settings = {
  pointsPerCurrencyUnit: 1,
  minAmountCents: 100,
  currency: 'EUR',
  dailyGamePointCap: 150,
}

let ledgerN = 0
const entry = (
  teacherId: string,
  delta: number,
  kind: LedgerEntry['kind'],
  reason: string,
  createdAt: string,
  refType: LedgerEntry['refType'] = null,
  refId: string | null = null,
  createdBy = 'u_admin',
): LedgerEntry => ({
  id: uid('le', ++ledgerN),
  teacherId,
  delta,
  kind,
  reason,
  refType,
  refId,
  createdAt,
  createdBy,
})

let saleN = 0
const sale = (teacherId: string, amountCents: number, note: string, daysAgo: number, hour: number): Sale => ({
  id: uid('s', ++saleN),
  teacherId,
  amountCents,
  pointsEarned: Math.floor((amountCents / 100) * settings.pointsPerCurrencyUnit),
  note,
  voidedAt: null,
  createdAt: iso(daysAgo, hour),
})

const seedSales: Sale[] = [
  sale('t_001', 450, 'Flat white ×2', 26, 8),
  sale('t_001', 320, 'Cortado', 19, 10),
  sale('t_001', 780, 'Beans 250 g + filter', 12, 8),
  sale('t_001', 510, 'Flat white, croissant', 5, 9),
  sale('t_001', 290, 'Espresso', 1, 11),
  sale('t_002', 620, 'Two lattes to go', 21, 7),
  sale('t_002', 340, 'Cappuccino', 14, 9),
  sale('t_002', 900, 'Grinder beans', 6, 12),
  sale('t_002', 280, 'Americano', 2, 8),
  sale('t_003', 400, 'Oat flat white', 17, 10),
  sale('t_003', 520, 'Cold brew', 8, 11),
  sale('t_003', 300, 'Macchiato', 3, 9),
  sale('t_004', 650, 'Beans 500 g', 10, 8),
  sale('t_004', 310, 'Espresso ×2', 4, 9),
  sale('t_005', 260, 'Tea', 9, 10),
]

const seedLedger: LedgerEntry[] = []

seedSales.forEach((s) => {
  seedLedger.push(
    entry(s.teacherId, s.pointsEarned, 'COFFEE_PURCHASE', `Coffee sale · ${s.note}`, s.createdAt, 'sale', s.id),
  )
})

seedLedger.push(
  entry('t_001', 60, 'GAME_REWARD', 'Quiz · English · 6/6 correct', iso(4, 18), 'game', 'g_0001', 'u_1'),
  entry('t_001', 40, 'GAME_REWARD', 'Quiz · Math · 4/6 correct', iso(2, 19), 'game', 'g_0002', 'u_1'),
  entry('t_002', 80, 'GAME_REWARD', 'Quiz · Science · 8/8 correct', iso(3, 20), 'game', 'g_0003', 'u_2'),
  entry('t_003', 50, 'GAME_REWARD', 'Quiz · History · 5/6 correct', iso(6, 17), 'game', 'g_0004', 'u_3'),
  entry('t_004', 30, 'GAME_REWARD', 'Quiz · Math · 3/6 correct', iso(1, 21), 'game', 'g_0005', 'u_4'),
  entry('t_001', -150, 'REDEMPTION', 'Exam Technique Clinic', iso(7, 12), 'booking', 'b_0001', 'u_1'),
  entry('t_002', -200, 'REDEMPTION', 'Conversation Lab', iso(5, 13), 'booking', 'b_0002', 'u_2'),
  entry('t_001', 25, 'ADJUSTMENT', 'Goodwill: slow service on 28 Nov', iso(3, 15), 'manual', null),
  entry('t_005', -40, 'ADJUSTMENT', 'Correction: sale logged against wrong teacher', iso(2, 10), 'manual', null),
)

const bookings: Booking[] = [
  { id: 'b_0001', teacherId: 't_001', courseId: 'c_005', pointsCost: 150, status: 'COMPLETED', scheduledAt: iso(6, 17), createdAt: iso(7, 12) },
  { id: 'b_0002', teacherId: 't_002', courseId: 'c_001', pointsCost: 200, status: 'CONFIRMED', scheduledAt: iso(-3, 18), createdAt: iso(5, 13) },
  { id: 'b_0003', teacherId: 't_004', courseId: 'c_003', pointsCost: 250, status: 'CANCELLED', scheduledAt: iso(2, 16), createdAt: iso(9, 9) },
]

bookings
  .filter((b) => b.status === 'CANCELLED')
  .forEach((b) => {
    seedLedger.push(entry(b.teacherId, b.pointsCost, 'REFUND', 'Booking cancelled · refund', iso(2, 12), 'booking', b.id))
  })

const games: GameRound[] = [
  { id: 'g_0001', teacherId: 't_001', kind: 'QUIZ', pointsEarned: 60, correct: 6, total: 6, createdAt: iso(4, 18) },
  { id: 'g_0002', teacherId: 't_001', kind: 'QUIZ', pointsEarned: 40, correct: 4, total: 6, createdAt: iso(2, 19) },
  { id: 'g_0003', teacherId: 't_002', kind: 'QUIZ', pointsEarned: 80, correct: 8, total: 8, createdAt: iso(3, 20) },
  { id: 'g_0004', teacherId: 't_003', kind: 'QUIZ', pointsEarned: 50, correct: 5, total: 6, createdAt: iso(6, 17) },
  { id: 'g_0005', teacherId: 't_004', kind: 'QUIZ', pointsEarned: 30, correct: 3, total: 6, createdAt: iso(1, 21) },
]

export function seed(): Database {
  const db: Database = {
    users,
    teachers,
    ledger: seedLedger,
    sales: seedSales,
    courses,
    bookings,
    games,
    questions,
    settings,
    session: { userId: 'u_admin' },
  }
  localStorage.setItem(KEY, JSON.stringify(db))
  return db
}

export function load(): Database {
  const raw = localStorage.getItem(KEY)
  if (!raw) return seed()
  try {
    return JSON.parse(raw) as Database
  } catch {
    return seed()
  }
}

export function save(db: Database) {
  localStorage.setItem(KEY, JSON.stringify(db))
}

export function resetAll(): Database {
  localStorage.removeItem(KEY)
  return seed()
}
