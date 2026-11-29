/**
 * App frame: floating top controls, glass tab bar, theme and system bars,
 * and the sheets that open from anywhere (menu, settings, helper phones).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { haptic, setSystemBars } from '../../lib/native'
import { subscribePrefs, getPrefs } from '../../lib/prefs'
import { Mark } from '../ui/Art'
import { FlowProvider, useFlow } from '../flow/Flow'
import { TabBar } from './TabBar'
import { MenuSheet } from '../sheets/MenuSheet'
import { SettingsSheet } from '../sheets/SettingsSheet'
import { PhonesSheet } from '../sheets/PhonesSheet'

type SheetName = 'menu' | 'settings' | 'phones' | null
const ShellCtx = createContext<{ open: (s: SheetName) => void }>({ open: () => {} })
export const useShell = () => useContext(ShellCtx)

const BG = { light: '#F4F3EF', dark: '#111110' }

/** Applies light/dark to the document and the Android system bars. */
export function useTheme() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const choice = getPrefs().theme
      const dark = choice === 'dark' || (choice === 'system' && media.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      setSystemBars(dark ? BG.dark : BG.light, dark)
    }
    apply()
    media.addEventListener('change', apply)
    const off = subscribePrefs(apply)
    return () => {
      media.removeEventListener('change', apply)
      off()
    }
  }, [])
}

function MenuIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M5 7h16" /><path d="M5 13h12" /><path d="M5 19h16" />
      </g>
    </svg>
  )
}

function TopBar({ onMenu, onProfile }: { onMenu: () => void; onProfile: () => void }) {
  const name = useStore((s) => s.settings.employerName)
  const { talk } = useFlow()
  return (
    <header className="u-top">
      <button type="button" className="u-round" aria-label="Menu" onClick={() => { haptic('light'); onMenu() }}><MenuIcon /></button>
      <button type="button" className="u-orb" aria-label="Talk to your home" onClick={talk}>
        <Mark size={40} color="var(--text)" voice="var(--warm)" />
      </button>
      <button type="button" className="u-avatar-btn" aria-label="Settings" onClick={() => { haptic('light'); onProfile() }}>
        {(name.trim()[0] ?? 'U').toUpperCase()}
      </button>
    </header>
  )
}

export function Shell() {
  const [sheet, setSheet] = useState<SheetName>(null)
  const { pathname } = useLocation()
  const unheard = useStore((s) => s.messages.filter((m) => m.from === 'helper' && !m.heard).length)
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const close = () => setSheet(null)
  return (
    <ShellCtx.Provider value={{ open: setSheet }}>
      <FlowProvider>
        <TopBar onMenu={() => setSheet('menu')} onProfile={() => setSheet('settings')} />
        <Outlet />
        <TabBar badge={pathname === '/app' ? 0 : unheard} onSide={() => setSheet('phones')} />
        <MenuSheet open={sheet === 'menu'} onClose={close} onSettings={() => setSheet('settings')} onPhones={() => setSheet('phones')} />
        <SettingsSheet open={sheet === 'settings'} onClose={close} />
        <PhonesSheet open={sheet === 'phones'} onClose={close} />
      </FlowProvider>
    </ShellCtx.Provider>
  )
}

export function AppRoot({ children }: { children: ReactNode }) {
  useTheme()
  return <div className="u">{children}</div>
}
