import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useApp } from '../../components/AppProvider'
import type { Course } from '../../lib/types'
import { Empty, Modal, fmtPoints } from '../../components/ui'

const LEVEL_TAG: Record<Course['level'], string> = {
  Beginner: 'tag-green',
  Intermediate: 'tag-blue',
  Advanced: 'tag-purple',
}

export default function Courses() {
  const { toast } = useApp()
  const [courses, setCourses] = useState<Course[]>([])
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)

  const load = useCallback(async () => {
    setCourses(await api.listCourses())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const payload = {
      title: String(f.get('title')),
      subject: String(f.get('subject')),
      description: String(f.get('description')),
      pointsCost: Number(f.get('pointsCost')),
      durationMin: Number(f.get('durationMin')),
      level: String(f.get('level')) as Course['level'],
      capacity: Number(f.get('capacity')),
    }
    try {
      if (editing) {
        await api.updateCourse(editing.id, payload)
        toast('Course updated')
      } else {
        await api.createCourse(payload)
        toast('Course created')
      }
      setCreating(false)
      setEditing(null)
      await load()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not save course', 'err')
    }
  }

  async function toggle(c: Course) {
    await api.updateCourse(c.id, { active: !c.active })
    await load()
  }

  const open = creating || editing

  return (
    <>
      <div className="grid grid-3">
        {courses.map((c) => (
          <div key={c.id} className="course" style={c.active ? undefined : { opacity: 0.6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={`tag ${LEVEL_TAG[c.level]}`}>{c.level}</span>
              <span className="tag">{c.subject}</span>
              {!c.active && <span className="tag tag-red">Hidden</span>}
              <span style={{ marginLeft: 'auto' }} className="dim tiny">{c.durationMin} min</span>
            </div>

            <div>
              <h3 style={{ fontSize: 16, letterSpacing: '-0.015em' }}>{c.title}</h3>
              <p className="small muted" style={{ marginTop: 4 }}>{c.description}</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}>
              <div>
                <div className="row-sub">Cost</div>
                <div className="course-cost">
                  {fmtPoints(c.pointsCost)}
                  <span className="unit">pts</span>
                </div>
              </div>
              <div>
                <div className="row-sub">Enrolled</div>
                <div className="mono small">{c.enrolled}/{c.capacity}</div>
              </div>
            </div>

            <div className="bar">
              <div
                className={c.enrolled >= c.capacity ? 'bar-fill amber' : 'bar-fill'}
                style={{ width: `${Math.min(100, (c.enrolled / c.capacity) * 100)}%` }}
              />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-sm" onClick={() => setEditing(c)}>Edit</button>
              <button className="btn btn-sm btn-ghost" onClick={() => toggle(c)}>
                {c.active ? 'Hide' : 'Publish'}
              </button>
            </div>
          </div>
        ))}

        <button
          className="course"
          onClick={() => setCreating(true)}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 220,
            borderStyle: 'dashed',
            boxShadow: 'none',
            color: 'var(--ink-3)',
            background: 'transparent',
          }}
        >
          <div style={{ fontSize: 22, lineHeight: 1 }}>+</div>
          <div className="small">Add a course</div>
        </button>
      </div>

      {courses.length === 0 && !open && <Empty title="No courses yet" body="Add your first course to open the exchange." />}

      {open && (
        <Modal
          title={editing ? 'Edit course' : 'New course'}
          onClose={() => {
            setCreating(false)
            setEditing(null)
          }}
        >
          <form id="course-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="c-title">Title</label>
              <input id="c-title" name="title" className="input" defaultValue={editing?.title} required autoFocus />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="c-subject">Subject</label>
                <input id="c-subject" name="subject" className="input" defaultValue={editing?.subject ?? 'English'} required />
              </div>
              <div className="field">
                <label htmlFor="c-level">Level</label>
                <select id="c-level" name="level" className="select" defaultValue={editing?.level ?? 'Beginner'}>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="c-desc">Description</label>
              <textarea id="c-desc" name="description" className="textarea" defaultValue={editing?.description} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div className="field">
                <label htmlFor="c-cost">Cost (pts)</label>
                <input id="c-cost" name="pointsCost" className="input mono" type="number" min="10" step="10" defaultValue={editing?.pointsCost ?? 200} required />
              </div>
              <div className="field">
                <label htmlFor="c-dur">Duration</label>
                <input id="c-dur" name="durationMin" className="input mono" type="number" min="15" step="15" defaultValue={editing?.durationMin ?? 60} required />
              </div>
              <div className="field">
                <label htmlFor="c-cap">Capacity</label>
                <input id="c-cap" name="capacity" className="input mono" type="number" min="1" defaultValue={editing?.capacity ?? 10} required />
              </div>
            </div>
          </form>
          <div className="modal-foot" style={{ padding: 0, marginTop: 16 }}>
            <button
              className="btn"
              type="button"
              onClick={() => {
                setCreating(false)
                setEditing(null)
              }}
            >
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" form="course-form">
              {editing ? 'Save changes' : 'Create course'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
