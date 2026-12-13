/**
 * The side menu on a wide screen (a laptop or desktop browser). On a phone it is hidden and the
 * floating tab bar and top bar do the same work. Everything here calls what the phone layout calls:
 * the same tabs, the same talk modes, the same sheets.
 */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { useTr } from '../../lib/uiText'
import { Orb } from '../ui/Orb'
import { MyFace } from '../ui/MyFace'
import { IBasket, IMic, IPeople, IPhone, ISettings, ISpark } from '../ui/Icons'
import { useFlow } from '../flow/Flow'
import { TABS, activeTab } from './TabBar'

type Props = { badge?: number; onOpen: (s: 'shopping' | 'settings' | 'phones') => void }

const WIDE = '(min-width: 1100px)'

/** True on a laptop-wide window. On a phone the side menu is not put on the page at all. */
function useWide() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(WIDE).matches)
  useEffect(() => {
    const m = window.matchMedia(WIDE)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

export function DeskNav(props: Props) {
  return useWide() ? <Side {...props} /> : null
}

function Side({ badge, onOpen }: Props) {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const current = activeTab(pathname)
  const tl = useTr()
  const { talk, phase } = useFlow()
  const name = useStore((s) => s.settings.employerName)
  const people = useStore((s) => s.helpers.length)
  const toBuy = useStore((s) => s.shopping.filter((x) => !x.done).length)
  const listening = phase === 'listening'

  return (
    <aside className="u-desk" aria-label="Unisay">
      <div className="u-desk-brand">
        <Orb size={40} mode={phase === 'thinking' ? 'thinking' : 'idle'} draw={false} />
        <div>
          <div className="u-desk-name">Unisay</div>
          <div className="u-desk-tag">Speak once. Run the home.</div>
        </div>
      </div>

      <button type="button" className={`u-desk-talk${listening ? ' live' : ''}`} onClick={() => talk()} data-tip="talk" aria-label="Talk to your home">
        <span className="u-desk-talk-orb"><Orb size={34} mode={listening ? 'listening' : 'idle'} level={0.4} draw={false} /></span>
        <span className="u-desk-talk-words">
          <b>{listening ? 'Listening...' : 'Talk to your home'}</b>
          <small>{listening ? 'Stops when you pause' : 'Any language, any mix'}</small>
        </span>
      </button>

      <nav className="u-desk-nav" aria-label="Main">
        {TABS.map((t, i) => {
          const Icon = t.icon
          const on = i === current
          return (
            <button
              key={t.to}
              type="button"
              className="u-desk-item"
              aria-current={on ? 'page' : undefined}
              onClick={() => { if (!on) nav(t.to, { replace: true }) }}
            >
              <Icon size={21} strokeWidth={on ? 2.1 : 1.8} filled={on} />
              <span>{t.label === 'Ask' ? 'Unisay AI' : tl(t.label.toLowerCase() as 'home' | 'people' | 'ledger' | 'ask')}</span>
              {t.to === '/app' && !!badge && <span className="u-desk-count">{badge}</span>}
              {t.to === '/app/people' && people > 0 && <span className="u-desk-soft">{people}</span>}
            </button>
          )
        })}
      </nav>

      <div className="u-desk-label">Quick start</div>
      <div className="u-desk-quick">
        <button type="button" onClick={() => talk('auto')}><IMic size={18} /> Tell your helpers</button>
        <button type="button" onClick={() => talk('people')}><IPeople size={18} /> Add people by voice</button>
        <button type="button" onClick={() => talk('ask')}><ISpark size={18} /> Ask Unisay AI</button>
      </div>

      <div className="u-desk-foot">
        <button type="button" className="u-desk-item" onClick={() => onOpen('phones')}><IPhone size={20} /> <span>Helper phones</span></button>
        <button type="button" className="u-desk-item" onClick={() => onOpen('shopping')}><IBasket size={20} /> <span>Shopping list</span>{toBuy > 0 && <span className="u-desk-soft">{toBuy}</span>}</button>
        <button type="button" className="u-desk-me" onClick={() => onOpen('settings')} aria-label="Settings">
          <MyFace size={36} />
          <span className="u-desk-who"><b>{name || 'You'}</b><small>Settings</small></span>
          <ISettings size={18} />
        </button>
      </div>
    </aside>
  )
}
