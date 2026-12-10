/**
 * Job field: the built-in jobs, the custom jobs this home already made, and "Custom job...",
 * which asks for a name and lets you pick (or type) any emoji for it.
 */
import { useMemo, useState } from 'react'
import type { CustomJob, Role } from '../../lib/types'
import { ROLES } from '../../lib/i18n'
import { EMOJI_CHOICES, firstEmoji, guessEmoji, homeJobs } from '../../lib/jobs'
import { useStore } from '../../lib/store'
import { haptic } from '../../lib/native'

const NEW = '__new'

export function JobPicker({ role, job, onChange, label = 'Job' }: { role: Role; job?: CustomJob; onChange: (role: Role, job?: CustomJob) => void; label?: string }) {
  const helpers = useStore((s) => s.helpers)
  const jobs = useStore((s) => s.settings.jobs)
  const saved = useMemo(() => homeJobs(helpers, jobs), [helpers, jobs])
  const match = job ? saved.find((j) => j.label.toLowerCase() === job.label.trim().toLowerCase() && j.emoji === job.emoji) : undefined
  // Typing a new job: stay in "custom" mode even when the name happens to equal a saved one.
  const [typing, setTyping] = useState(Boolean(job) && !match)
  const [picked, setPicked] = useState(false)
  const [grid, setGrid] = useState(false)
  const custom = Boolean(job) && (typing || !match)
  const value = custom ? NEW : match ? `job:${match.label}` : role

  return (
    <div className="u-job">
      <label className="u-field">{label}
        <select
          value={value}
          onChange={(e) => {
            const v = e.target.value
            if (v === NEW) {
              setTyping(true)
              setPicked(false)
              setGrid(false)
              onChange('other', { label: '', emoji: '⭐' })
            } else if (v.startsWith('job:')) {
              setTyping(false)
              const j = saved.find((x) => x.label === v.slice(4))
              onChange('other', j)
            } else {
              setTyping(false)
              onChange(v as Role, undefined)
            }
          }}
        >
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.emoji}  {v.label}</option>)}
          {saved.length > 0 && (
            <optgroup label="Your jobs">
              {saved.map((j) => <option key={j.label} value={`job:${j.label}`}>{j.emoji}  {j.label}</option>)}
            </optgroup>
          )}
          <option value={NEW}>＋  Custom job...</option>
        </select>
      </label>

      {custom && job && (
        <div className="u-job-new">
          <div className="u-job-row">
            <button type="button" className="u-job-emoji" aria-label={`Emoji for this job: ${job.emoji}. Tap to change`} aria-expanded={grid} onClick={() => { haptic('tick'); setGrid(!grid) }}>
              <span aria-hidden>{job.emoji}</span>
            </button>
            <input
              className="u-job-name"
              aria-label="Job name"
              value={job.label}
              maxLength={24}
              autoFocus={!job.label}
              placeholder="Job name, e.g. Gardener"
              onChange={(e) => onChange('other', { label: e.target.value, emoji: picked ? job.emoji : guessEmoji(e.target.value) })}
            />
          </div>
          {grid ? (
            <div className="u-emoji-grid" role="group" aria-label="Choose an emoji">
              {EMOJI_CHOICES.map((em) => (
                <button type="button" key={em} aria-label={em} aria-pressed={job.emoji === em} onClick={() => { haptic('tick'); setPicked(true); setGrid(false); onChange('other', { ...job, emoji: em }) }}>{em}</button>
              ))}
              <input
                className="u-emoji-own"
                aria-label="Or type any emoji"
                placeholder="Or type any emoji here"
                onChange={(e) => {
                  const em = firstEmoji(e.target.value)
                  if (!em) return
                  setPicked(true)
                  setGrid(false)
                  onChange('other', { ...job, emoji: em })
                }}
              />
            </div>
          ) : (
            <small className="u-hint">Tap the emoji to change it. This job is saved for next time.</small>
          )}
        </div>
      )}
    </div>
  )
}
