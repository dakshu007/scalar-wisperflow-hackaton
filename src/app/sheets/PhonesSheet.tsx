/** Switch to a helper's phone: the screen they see, in their language. */
import { useNavigate } from 'react-router-dom'
import { IChevron as ChevronRight } from '../ui/Icons'
import { useStore } from '../../lib/store'
import { LANGS, UI, langStyle } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { haptic } from '../../lib/native'
import { ArtPhone } from '../ui/Art'
import { Avatar, Sheet } from '../ui/kit'

export function PhonesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const helpers = useStore((s) => s.helpers)
  const messages = useStore((s) => s.messages)
  const nav = useNavigate()
  return (
    <Sheet open={open} onClose={onClose} label="Helper phones" title="Helper phones" action={<button className="u-done" onClick={onClose}>Done</button>}>
      <div className="u-hero-card green" style={{ marginBottom: 14 }}>
        <div className="u-hero-art"><ArtPhone style={{ width: '62%', height: 'auto' }} /></div>
        <h3>No app. Nothing to read.</h3>
        <p style={{ marginBottom: 2 }}>Each helper gets a voice-first screen in their own language: big play buttons and one mic to reply.</p>
      </div>
      <div className="u-list">
        {helpers.map((h) => {
          const unheard = messages.filter((m) => m.helperId === h.id && m.from === 'employer' && !m.heard).length
          return (
            <button key={h.id} className="u-item" onClick={() => { haptic('light'); onClose(); nav(`/h/${h.id}`) }}>
              <Avatar helper={h} size={44} />
              <span style={{ flex: 1 }}>
                {h.name}
                <small style={langStyle(h.lang)}>{jobLabel(h)} · {UI[h.lang].from} · {LANGS[h.lang].native}</small>
              </span>
              {unheard > 0 && <span className="u-pill off">{unheard} new</span>}
              <ChevronRight size={20} className="u-muted" />
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
