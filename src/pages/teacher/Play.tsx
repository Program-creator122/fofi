import { useEffect, useMemo, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { QuizQuestion } from '../../lib/types'
import { Card, Progress, fmtPoints } from '../../components/ui'

const ROUND_SIZE = 5
const SUBJECTS = ['All subjects', 'English', 'Math', 'Science', 'History']

type Phase = 'idle' | 'playing' | 'done'

export default function Play() {
  const { toast, refresh } = useApp()
  const [subject, setSubject] = useState('All subjects')
  const [pool, setPool] = useState<QuizQuestion[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState<{ points: number; capped: boolean; balance: number } | null>(null)
  const [allowance, setAllowance] = useState<{ earnedToday: number; cap: number } | null>(null)

  useEffect(() => {
    api.myBalance().then((b) => setAllowance({ earnedToday: b.earnedToday, cap: b.cap }))
  }, [phase])

  const questions = useMemo(() => pool.slice(0, ROUND_SIZE), [pool])
  const current = questions[index]

  async function start() {
    const qs = await api.quizPool(subject === 'All subjects' ? undefined : subject)
    if (qs.length < ROUND_SIZE) {
      toast('Not enough questions for that subject yet', 'err')
      return
    }
    setPool(qs)
    setIndex(0)
    setCorrect(0)
    setPicked(null)
    setResult(null)
    setPhase('playing')
  }

  async function pick(i: number) {
    if (picked !== null || !current) return
    setPicked(i)
    const isRight = i === current.answerIndex
    if (isRight) setCorrect((c) => c + 1)

    setTimeout(async () => {
      if (index + 1 < questions.length) {
        setIndex((n) => n + 1)
        setPicked(null)
      } else {
        const finalCorrect = correct + (isRight ? 1 : 0)
        try {
          const res = await api.submitGame('QUIZ', finalCorrect, questions.length)
          setResult({ points: res.points, capped: res.capped, balance: res.balance })
          setPhase('done')
          await refresh()
        } catch (err) {
          toast(err instanceof ApiError ? err.message : 'Could not record round', 'err')
          setPhase('idle')
        }
      }
    }, 780)
  }

  const remaining = allowance ? Math.max(0, allowance.cap - allowance.earnedToday) : 0

  return (
    <div className="split">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {phase === 'idle' && (
          <Card title="Start a round">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <p className="small muted">
                Five questions. 10 points per correct answer, plus a 20-point bonus for a clean
                sweep. Points land in your balance immediately and can be spent on courses.
              </p>

              <div className="field">
                <label htmlFor="subject">Subject</label>
                <select id="subject" className="select" value={subject} onChange={(e) => setSubject(e.target.value)}>
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: 20,
                  padding: 14,
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                }}
              >
                <div>
                  <div className="row-sub">Per correct answer</div>
                  <div className="mono" style={{ fontSize: 16 }}>+10 pts</div>
                </div>
                <div>
                  <div className="row-sub">Perfect round</div>
                  <div className="mono" style={{ fontSize: 16 }}>+20 pts</div>
                </div>
                <div>
                  <div className="row-sub">Max this round</div>
                  <div className="mono" style={{ fontSize: 16 }}>+70 pts</div>
                </div>
              </div>

              <button className="btn btn-accent" onClick={start} disabled={remaining <= 0}>
                {remaining <= 0 ? 'Daily play allowance used up' : 'Begin round'}
              </button>
            </div>
          </Card>
        )}

        {phase === 'playing' && current && (
          <Card
            title={`Question ${index + 1} of ${questions.length}`}
            actions={
              <div className="pips">
                {questions.map((_, i) => (
                  <span key={i} className={i < index ? 'pip done' : i === index ? 'pip now' : 'pip'} />
                ))}
              </div>
            }
          >
            <div className="game-stage">
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="tag tag-blue">{current.subject}</span>
                <span className="tag">{correct} correct so far</span>
              </div>

              <h2 style={{ fontSize: 19, letterSpacing: '-0.015em', lineHeight: 1.4 }}>
                {current.prompt}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {current.options.map((opt, i) => {
                  let cls = 'option'
                  if (picked !== null) {
                    if (i === current.answerIndex) cls += ' correct'
                    else if (i === picked) cls += ' wrong'
                  }
                  return (
                    <button key={opt} className={cls} onClick={() => pick(i)} disabled={picked !== null}>
                      <span className="option-key">{String.fromCharCode(65 + i)}</span>
                      {opt}
                    </button>
                  )
                })}
              </div>
            </div>
          </Card>
        )}

        {phase === 'done' && result && (
          <Card title="Round complete">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span className="mono" style={{ fontSize: 44, letterSpacing: '-0.03em', color: 'var(--accent)' }}>
                  +{result.points}
                </span>
                <span className="muted">points earned</span>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="small muted">Correct answers</span>
                  <span className="mono small">{correct} / {questions.length}</span>
                </div>
                <Progress value={correct} max={questions.length} />
              </div>

              {result.capped && (
                <div className="tag tag-amber" style={{ alignSelf: 'flex-start' }}>
                  Daily play cap reached — points were reduced
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                }}
              >
                <span className="small muted">New balance</span>
                <span className="mono" style={{ fontSize: 18 }}>{fmtPoints(result.balance)} pts</span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={start}>
                  Play another round
                </button>
                <button className="btn" onClick={() => setPhase('idle')}>
                  Change subject
                </button>
              </div>
            </div>
          </Card>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card title="Daily allowance">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="small muted">Used today</span>
              <span className="mono small">{allowance?.earnedToday ?? 0} / {allowance?.cap ?? 0}</span>
            </div>
            <Progress value={allowance?.earnedToday ?? 0} max={allowance?.cap ?? 1} amber />
            <p className="tiny dim">
              The cap exists so the quiz stays a warm-up, not a way to farm course credits faster
              than buying coffee.
            </p>
          </div>
        </Card>

        <Card title="How scoring works">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              ['Correct answer', '+10 pts'],
              ['All five correct', '+20 pts bonus'],
              ['Wrong answer', '0 pts, no penalty'],
              ['Daily cap', '150 pts'],
            ].map(([a, b]) => (
              <div key={a} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="small muted">{a}</span>
                <span className="mono small">{b}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
