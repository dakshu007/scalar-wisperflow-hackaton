/**
 * App frame: floating top controls, glass tab bar with sliding pages,
 * the left drawer, theme + system bars, and sheets that open from anywhere.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { haptic, isNative, setSystemBars } from '../../lib/native'
import { subscribePrefs, getPrefs, usePrefs } from '../../lib/prefs'
import { scrollPageTop } from '../../lib/layers'
import { exitApp, setBackHandler } from '../../lib/back'
import { useToast } from '../ui/kit'
import { Orb } from '../ui/Orb'
import { IMenu } from '../ui/Icons'
import { FlowProvider, useFlow } from '../flow/Flow'
import { TabBar, activeTab } from './TabBar'
import { Drawer } from './Drawer'
import { ShoppingSheet } from '../sheets/ShoppingSheet'
import { SettingsSheet } from '../sheets/SettingsSheet'
import { PhonesSheet } from '../sheets/PhonesSheet'
import { IncomingSheet } from '../sheets/IncomingSheet'
import { watchShares } from '../../lib/inbox'
import { watchMornings } from '../../lib/reminders'
import { getState, subscribeState } from '../../lib/store'
import { Welcome } from '../onboarding/Welcome'
import { Tips } from '../onboarding/Tips'
import { useLite } from '../../lib/lite'
import { MyFace } from '../ui/MyFace'
import { WIDGET_ASK, watchWidgets } from '../../lib/widgets'
import { onWidget } from '../../lib/native'
import { DeskNav } from './DeskNav'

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
  const { talk, phase } = useFlow()
  return (
    <header className="u-top">
      <button type="button" className="u-round" aria-label="Menu" onClick={() => { haptic('light'); onMenu() }}><IMenu size={26} /></button>
      {/* The orb: tap to talk (the button beside the tab bar can also be held to choose). */}
      <button type="button" className="u-orb" aria-label="Start talking" onClick={() => talk()}>
        <Orb size={58} mode={phase === 'thinking' ? 'thinking' : 'idle'} />
      </button>
      <button type="button" className="u-avatar-btn" aria-label="Settings" onClick={() => { haptic('light'); onProfile() }}>
        <MyFace size={52} bare />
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
  // A CSS animation runs on the compositor, so it stays smooth while React is still building the new screen.
  // The old screen is not animated out: two full pages moving at once was what made tab switches stutter.
  return (
    <div key={idx} className={dir > 0 ? 'u-tabpage from-right' : dir < 0 ? 'u-tabpage from-left' : 'u-tabpage'}>
      {outlet}
    </div>
  )
}

/** Back from an inner tab goes Home; on Home, the first back asks and the second quits. */
function useBackRules() {
  const nav = useNavigate()
  const toast = useToast()
  const { pathname } = useLocation()
  const lastBack = useRef(0)
  useEffect(() => {
    setBackHandler(() => {
      if (/\/app\/(people|ledger|ask)\/?$/.test(pathname)) {
        nav('/app', { replace: true })
        return true
      }
      if (/\/app\/?$/.test(pathname)) {
        if (Date.now() - lastBack.current < 2200) {
          exitApp()
        } else {
          lastBack.current = Date.now()
          haptic('medium')
          toast('Swipe back again to quit Unisay', { ms: 2200 })
        }
        return true
      }
      return false
    })
    return () => setBackHandler(null)
  }, [pathname, nav, toast])
}

export function Shell() {
  const [sheet, setSheet] = useState<SheetName>(null)
  const { pathname } = useLocation()
  useBackRules()
  useEffect(() => { watchShares(); watchMornings(subscribeState); watchWidgets(getState, subscribeState) }, [])
  // The store could not save a change (this browser's storage is full): say it once, not on every change.
  const toast = useToast()
  const warned = useRef(0)
  useEffect(() => {
    const full = () => {
      if (Date.now() - warned.current < 15_000) return
      warned.current = Date.now()
      toast('This phone has no room left to save. The last change is not saved: free some space in the browser, then try again.', { ms: 9000 })
    }
    window.addEventListener('unisay:not-saved', full)
    return () => window.removeEventListener('unisay:not-saved', full)
  }, [toast])
  const unheard = useStore((s) => s.messages.filter((m) => m.from === 'helper' && !m.heard).length)
  const close = () => setSheet(null)
  return (
    <ShellCtx.Provider value={{ open: setSheet }}>
      <FlowProvider>
        <TopBar onMenu={() => setSheet('drawer')} onProfile={() => setSheet('settings')} />
        <Pages />
        <TabBar badge={pathname === '/app' ? 0 : unheard} />
        <DeskNav badge={pathname === '/app' ? 0 : unheard} onOpen={(s) => setSheet(s)} />
        <Drawer open={sheet === 'drawer'} onClose={close} onOpen={(s) => setSheet(s)} />
        <ShoppingSheet open={sheet === 'shopping'} onClose={close} />
        <SettingsSheet open={sheet === 'settings'} onClose={close} />
        <PhonesSheet open={sheet === 'phones'} onClose={close} />
        <IncomingSheet />
        <Tips />
        <WidgetTaps />
      </FlowProvider>
    </ShellCtx.Provider>
  )
}

/** A tap on a home screen widget (Android): read today or the month aloud in the Ask tab, or start listening. */
function WidgetTaps() {
  const { talk } = useFlow()
  const nav = useNavigate()
  const talkRef = useRef(talk)
  talkRef.current = talk
  useEffect(() => {
    onWidget((action) => {
      // A moment for the app to settle after it was opened from the home screen.
      setTimeout(() => {
        if (action === 'talk') talkRef.current()
        else if (action === 'today' || action === 'month') nav('/app/ask', { state: { ask: WIDGET_ASK[action], at: Date.now() } })
      }, 600)
    })
  }, [nav])
  return null
}

/** When a field is focused, keep it in view once the keyboard has opened. */
function useKeepFocusVisible() {
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement
      if (!el.matches?.('input, textarea')) return
      setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 320)
    }
    // A phone browser that lays the keyboard over the page (instead of making the page shorter) leaves
    // a sheet at the bottom behind the keyboard. --kb is how much of the page the keyboard covers;
    // sheets sit above it (app.css). Where the page itself gets shorter, this stays 0.
    const vv = window.visualViewport
    const root = document.documentElement
    const measure = () => {
      if (!vv) return
      // Zoomed in with two fingers: the view is smaller on purpose, not because of a keyboard.
      if (vv.scale > 1.01) { root.style.setProperty('--kb', '0px'); return }
      const covered = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)))
      root.style.setProperty('--kb', covered > 80 ? `${covered}px` : '0px')
    }
    const onResize = () => {
      measure()
      const el = document.activeElement as HTMLElement | null
      if (el?.matches?.('input, textarea')) setTimeout(() => el.scrollIntoView({ block: 'center' }), 60)
    }
    document.addEventListener('focusin', onFocus)
    vv?.addEventListener('resize', onResize)
    vv?.addEventListener('scroll', measure)
    return () => {
      document.removeEventListener('focusin', onFocus)
      vv?.removeEventListener('resize', onResize)
      vv?.removeEventListener('scroll', measure)
      root.style.removeProperty('--kb')
    }
  }, [])
}

export function AppRoot({ children, welcome }: { children: ReactNode; welcome?: boolean }) {
  useTheme()
  useKeepFocusVisible()
  const { easy } = usePrefs()
  const lite = useLite()
  // Only the page scrolls, never the document behind it: a scrolled document carried the tab bar up to the middle of the screen.
  useEffect(() => {
    document.documentElement.classList.add('u-lock')
    return () => document.documentElement.classList.remove('u-lock')
  }, [])
  return (
    <div className="u" data-easy={easy ? '' : undefined} data-native={isNative ? '' : undefined} data-lite={lite ? '' : undefined}>
      <div className="u-page" id="u-page">{children}</div>
      <div id="u-layers" />
      {welcome && <Welcome />}
    </div>
  )
}
