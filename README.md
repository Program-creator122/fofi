# Beanboard

A points programme where teachers **earn from coffee and from playing**, and **exchange points for courses**.

- **Admin** logs coffee sales at the counter, manages teachers, courses, bookings and earning rules.
- **Teachers** watch their balance, play short quiz rounds to top up, and spend points on course sessions.

## Run it

```bash
cd web
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5173).

```bash
npm run build     # type-check + production bundle
npm run preview   # serve the built bundle
```

## Demo accounts

The login screen has a **Show demo accounts** button. All accounts sign in with an email only — no password, this is a local prototype.

| Role | Email |
|---|---|
| Administrator | `admin@beanboard.example` |
| Teacher | `ana@school.example` |
| Teacher | `mert@school.example` |
| Teacher | `lena@school.example` |
| Teacher | `tomas@school.example` |
| Teacher (suspended) | `priya@school.example` |

Data lives in `localStorage` under `beanboard.db.v1`. **Reset demo data** in the sidebar restores the seed.

## How points work

| Action | Points |
|---|---|
| Coffee purchase | 1 pt per €1 spent (rounded down, min €1.00) |
| Correct quiz answer | +10 |
| Perfect round (5/5) | +20 bonus |
| Daily cap on play earnings | 150 pts |
| Course redemption | 150 – 400 pts |

## Architecture

```
web/src/
  lib/types.ts     shared domain types
  lib/seed.ts      seeded demo database (teachers, sales, ledger, courses, questions)
  lib/api.ts       async API surface — every call validates, enforces role, writes the ledger
  components/      AppProvider (session + toasts), Shell (nav), ui primitives, icons
  pages/admin/     Overview, Teachers, Sales, Courses, Bookings, Settings
  pages/teacher/   Home, Play, Catalogue, Mine
  pages/Login.tsx  account picker
```

`lib/api.ts` is written to mirror a real server: it checks the actor's role on every call, throws
typed `ApiError`s with HTTP-style status codes, and never returns raw state. Swapping it for
`fetch('/api/v1/...')` is a mechanical change — the signatures already match the contract in
`../docs/api-spec.md`.

### Design decisions worth knowing

**Points are an append-only ledger.** No mutable balance column. `balanceOf()` sums the entries.
Voiding a sale or cancelling a booking writes a *compensating* entry rather than deleting the
original, so every balance is reconstructable and every refund is traceable to its cause.

**Booking cost is snapshotted.** `Booking.pointsCost` is copied at booking time. Raising a course
price later does not rewrite the history of past bookings.

**Redemption checks balance inside the write.** `api.book()` re-reads the balance, compares it to
the course cost, and writes the ledger entry and booking together. In a real deployment this needs
a `pg_advisory_xact_lock(hashtext(teacherId))` around the read-check-write, as specified in
`../docs/coffee-points-design.md` §5 — two concurrent requests would otherwise both pass the check
and drive a balance negative.

**Suspended teachers cannot sign in.** `api.login()` rejects them before a session is created.
Their ledger is preserved.

## What's not built yet

- Real persistence (Postgres) and a real auth flow — currently localStorage + email-only login
- Email invites
- Points expiry (would need a nightly `EXPIRY` ledger job)
- Admin analytics beyond the overview tiles
- The concurrency integration test described in the design doc
