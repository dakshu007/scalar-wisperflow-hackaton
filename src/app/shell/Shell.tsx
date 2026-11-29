/**
 * App frame: floating top controls, glass tab bar with sliding pages,
 * the left drawer, theme + system bars, and sheets that open from anywhere.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { haptic, setSystemBars } from '../../lib/native'
import { subscribePrefs, getPrefs } from '../../lib/prefs'
import { scrollPageTop } from '../../lib/layers'
import { Orb } from '../ui/Orb'
import { IMenu } from '../ui/Icons'
import { FlowProvider, useFlow } from '../flow/Flow'
import { TabBar, activeTab } from './TabBar'
import { Drawer } from './Drawer'
import { ShoppingSheet } from '../sheets/ShoppingSheet'
import { SettingsSheet } from '../sheets/SettingsSheet'
import { PhonesSheet } from '../sheets/PhonesSheet'

type SheetName = 'drawer' | 'shopping' | 'settings' | 'phones' | null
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

function TopBar({ onMenu, onProfile }: { onMenu: () => void; onProfile: () => void }) {
  const name = useStore((s) => s.settings.employerName)
  const { talk, phase } = useFlow()
  return (
    <header className="u-top">
      <button type="button" className="u-round" aria-label="Menu" onClick={() => { haptic('light'); onMenu() }}><IMenu size={26} /></button>
      <button type="button" className="u-orb" aria-label="Talk to your home" onClick={talk}>
        <Orb size={58} mode={phase === 'thinking' ? 'thinking' : 'idle'} />
      </button>
      <button type="button" className="u-avatar-btn" aria-label="Settings" onClick={() => { haptic('light'); onProfile() }}>
        {(name.trim()[0] ?? 'U').toUpperCase()}
      </button>
    </header>
  )
}

/** Tab pages slide in from the side you're moving towards. */
function Pages() {
  const outlet = useOutlet()
  const { pathname } = useLocation()
  const idx = activeTab(pathname)
  const prev = useRef(idx)
  const dir = idx === prev.current ? 0 : idx > prev.current ? 1 : -1
  useEffect(() => {
    prev.current = idx
    scrollPageTop()
  }, [idx])
  return (
    <AnimatePresence mode="popLayout" initial={false} custom={dir}>
      <motion.div
        key={idx}
        custom={dir}
        variants={{
          enter: (d: number) => ({ x: d * 56, opacity: 0 }),
          center: { x: 0, opacity: 1 },
          exit: (d: number) => ({ x: d * -56, opacity: 0 }),
        }}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ type: 'spring', stiffness: 420, damping: 40, opacity: { duration: 0.18 } }}
      >
        {outlet}
      </motion.div>
    </AnimatePresence>
  )
}

export function Shell() {
  const [sheet, setSheet] = useState<SheetName>(null)
  const { pathname } = useLocation()
  const unheard = useStore((s) => s.messages.filter((m) => m.from === 'helper' && !m.heard).length)
  const close = () => setSheet(null)
  return (
    <ShellCtx.Provider value={{ open: setSheet }}>
      <FlowProvider>
        <TopBar onMenu={() => setSheet('drawer')} onProfile={() => setSheet('settings')} />
        <Pages />
        <TabBar badge={pathname === '/app' ? 0 : unheard} onSide={() => setSheet('phones')} />
        <Drawer open={sheet === 'drawer'} onClose={close} onOpen={(s) => setSheet(s)} />
        <ShoppingSheet open={sheet === 'shopping'} onClose={close} />
        <SettingsSheet open={sheet === 'settings'} onClose={close} />
        <PhonesSheet open={sheet === 'phones'} onClose={close} />
      </FlowProvider>
    </ShellCtx.Provider>
  )
}

export function AppRoot({ children }: { children: ReactNode }) {
  useTheme()
  return (
    <div className="u">
      <div className="u-page" id="u-page">{children}</div>
      <div id="u-layers" />
    </div>
  )
}
