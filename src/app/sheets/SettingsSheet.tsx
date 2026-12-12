/** Settings: profile, AI, speaking language, appearance, feel and data. */
import { Bell, Copy, Moon, RotateCcw, ShieldCheck, Sunrise, Upload, Vibrate } from 'lucide-react'
import { makeBackup, restoreBackup } from '../../lib/backup'
import { loadDemo, resetState, setState, useStore } from '../../lib/store'
import type { Settings } from '../../lib/types'
import { setPrefs, usePrefs, type AppLang, type ThemeChoice } from '../../lib/prefs'
import { ensureNotificationPermission, haptic, isAndroid, isNative } from '../../lib/native'
import { IWhatsApp } from '../ui/Icons'
import { waNumber } from '../../lib/whatsapp'
import { Segmented, Sheet, Switch, useToast } from '../ui/kit'
import { ConnectRows } from './ConnectAI'
import { forgetFact } from '../../lib/memory'
import { useAI } from '../../lib/brain'
import { strongEarsPossible } from '../../lib/ears'
import { ITrash } from '../ui/Icons'
import { FaceButton } from '../ui/Face'
import { MyFace } from '../ui/MyFace'

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useStore((s) => s.settings)
  const helpers = useStore((s) => s.helpers.length)
  const prefs = usePrefs()
  useAI() // the switch below appears as soon as both keys are connected
  const canHearBetter = strongEarsPossible() && !prefs.localOnly
  const toast = useToast()
  const set = (patch: Partial<Settings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))

  return (
    <Sheet open={open} onClose={onClose} label="Settings" title="Settings" action={<button className="u-done" onClick={onClose}>Done</button>}>
      <p className="u-group-label">Your profile</p>
      <div className="u-list">
        <div className="u-item" style={{ cursor: 'default' }}>
          <FaceButton label={settings.photo ? 'Change your photo' : 'Add your photo'} onPhoto={(photo) => set({ photo })} badge={22}>
            <MyFace size={52} />
          </FaceButton>
          <div style={{ flex: 1, minWidth: 0 }}>
            <input
              aria-label="Your name"
              value={settings.employerName}
              onChange={(e) => set({ employerName: e.target.value })}
              placeholder="Your name"
              style={{ width: '100%', border: 0, outline: 'none', background: 'transparent', fontSize: 18, fontWeight: 500 }}
            />
            <small>Household · {helpers} {helpers === 1 ? 'person' : 'people'}{settings.photo && <> · <button type="button" className="u-link" onClick={() => { haptic('light'); set({ photo: undefined }) }}>Remove photo</button></>}</small>
          </div>
        </div>
        <label className="u-item" style={{ cursor: 'text' }}>
          <IWhatsApp size={22} style={{ color: 'var(--wa-text)', flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="off"
              aria-label="Your WhatsApp number"
              value={settings.phone ?? ''}
              onChange={(e) => set({ phone: e.target.value })}
              placeholder="Your WhatsApp number"
              style={{ width: '100%', border: 0, outline: 'none', background: 'transparent', fontSize: 17 }}
            />
            <small>{settings.phone?.trim() && !waNumber(settings.phone) ? 'Type the 10-digit mobile number, or include the country code.' : 'Optional. Lets a helper answer your note on WhatsApp with one tap.'}</small>
          </div>
        </label>
      </div>

      <p className="u-group-label">AI</p>
      <ConnectRows />

      <p className="u-group-label">I mostly speak</p>
      <Segmented
        label="Speaking language"
        value={settings.recogLang}
        onChange={(v) => set({ recogLang: v })}
        options={[{ value: 'en-IN', label: 'English mix' }, { value: 'ta-IN', label: 'தமிழ்' }, { value: 'hi-IN', label: 'हिन्दी' }]}
      />
      <p className="u-muted" style={{ fontSize: 13, margin: '8px 6px 0' }}>“English mix” understands Tanglish and Hinglish best.</p>

      <p className="u-group-label">Appearance</p>
      <Segmented<ThemeChoice>
        label="Theme"
        value={prefs.theme}
        onChange={(v) => setPrefs({ theme: v })}
        options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
      />

      <p className="u-group-label">Feel</p>
      <div className="u-list">
        <div className="u-item" style={{ cursor: 'default' }}>
          <span style={{ width: 22, textAlign: 'center', fontWeight: 600, fontSize: 18 }}>Aa</span>
          <span style={{ flex: 1 }}>Easy mode<small>Bigger text and one big Talk button - for parents and grandparents</small></span>
          <Switch label="Easy mode" checked={prefs.easy} onChange={(v) => { setPrefs({ easy: v }); haptic('medium') }} />
        </div>
        {isAndroid && (
          <div className="u-item" style={{ cursor: 'default' }}>
            <span style={{ width: 22, textAlign: 'center', fontWeight: 600, fontSize: 18 }}>“</span>
            <span style={{ flex: 1 }}>Show words while I speak<small>Turn off if the mic stops too early or misses words on this phone</small></span>
            <Switch label="Show words while I speak" checked={prefs.liveWords} onChange={(v) => setPrefs({ liveWords: v })} />
          </div>
        )}
        {canHearBetter && (
          <div className="u-item" style={{ cursor: 'default' }}>
            <span style={{ width: 22, textAlign: 'center', fontWeight: 600, fontSize: 18 }}>))</span>
            <span style={{ flex: 1 }}>Stronger listening<small>For noisy rooms. Your voice goes to ElevenLabs to be read, instead of the phone reading it. Words appear after you stop speaking.</small></span>
            <Switch label="Stronger listening" checked={prefs.strongEars} onChange={(v) => { setPrefs({ strongEars: v }); if (v) toast('On. Tap Talk and speak: the words appear when you stop. If it does not answer once, the phone listens by itself again.', { ms: 5200 }) }} />
          </div>
        )}
        <div className="u-item" style={{ cursor: 'default' }}>
          <Vibrate size={22} />
          <span style={{ flex: 1 }}>Haptics<small>A gentle tap on every touch</small></span>
          <Switch label="Haptics" checked={prefs.haptics} onChange={(v) => { setPrefs({ haptics: v }); if (v) haptic('medium') }} />
        </div>
        <div className="u-item" style={{ cursor: 'default' }}>
          <Bell size={22} />
          <span style={{ flex: 1 }}>Notifications<small>When a helper replies</small></span>
          <Switch label="Notifications" checked={prefs.notifications} onChange={async (v) => {
            setPrefs({ notifications: v })
            if (v && isNative && !(await ensureNotificationPermission())) {
              toast('Allow notifications for Unisay in Android settings.')
            }
          }} />
        </div>
        <div className="u-item" style={{ cursor: 'default' }}>
          <Sunrise size={22} />
          <span style={{ flex: 1 }}>Today at home<small>A summary every morning at 7</small></span>
          <Switch label="Today at home, every morning at 7" checked={prefs.morning} onChange={async (v) => {
            setPrefs({ morning: v })
            if (!v) return
            if (!isNative) { toast('The morning notification works in the Android app. Here, ask "What is happening at home today?"'); return }
            if (!(await ensureNotificationPermission())) toast('Allow notifications for Unisay in Android settings.')
          }} />
        </div>
      </div>

      {isAndroid && (
        <>
          <p className="u-group-label">WhatsApp</p>
          <div className="u-list">
            <div className="u-item" style={{ cursor: 'default' }}>
              <IWhatsApp size={22} />
              <span style={{ flex: 1 }}>Send the voice itself<small>Attach each note as a voice file in WhatsApp. Off sends the text with a tap-to-listen link.</small></span>
              <Switch label="Send the voice itself" checked={prefs.waAudio} onChange={(v) => setPrefs({ waAudio: v })} />
            </div>
          </div>
        </>
      )}

      <p className="u-group-label">What Unisay remembers</p>
      <div className="u-list">
        {(settings.memory ?? []).map((fact) => (
          <div key={fact} className="u-item" style={{ cursor: 'default' }}>
            <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{fact}</span>
            <button className="u-icon-btn" style={{ width: 38, height: 38 }} aria-label={`Forget: ${fact}`} onClick={() => { haptic('light'); forgetFact(fact); toast('Forgotten.') }}><ITrash size={16} /></button>
          </div>
        ))}
        {!(settings.memory ?? []).length && (
          <div className="u-item" style={{ cursor: 'default' }}>
            <span style={{ flex: 1 }}>Nothing yet<small>Say “Remember that Appa is diabetic” once. Unisay keeps it on this phone and uses it when it plans and writes notes.</small></span>
          </div>
        )}
      </div>

      <p className="u-group-label">Privacy</p>
      <div className="u-list">
        <div className="u-item" style={{ cursor: 'default' }}>
          <ShieldCheck size={22} />
          <span style={{ flex: 1 }}>Keep everything on this phone<small>No AI, no online translation, no online voices. Everyday sentences still work, in every language.</small></span>
          <Switch label="Keep everything on this phone" checked={prefs.localOnly} onChange={(v) => { setPrefs({ localOnly: v }); haptic('medium'); toast(v ? 'Nothing leaves this phone now.' : 'AI and natural voices are back on.') }} />
        </div>
      </div>

      <p className="u-group-label">App language</p>
      <Segmented<AppLang>
        label="App language"
        value={prefs.appLang}
        options={[{ value: 'en', label: 'English' }, { value: 'ta', label: 'தமிழ்' }, { value: 'hi', label: 'हिन्दी' }]}
        onChange={(v) => { setPrefs({ appLang: v }); haptic('tick') }}
      />
      <p className="u-muted" style={{ fontSize: 13, margin: '6px 6px 0' }}>The main buttons and Easy mode in your language. Helpers always hear their own.</p>

      <p className="u-group-label">Household</p>
      <div className="u-list">
        <button className="u-item" onClick={() => {
          if (!confirm('Replace your household with the sample one?')) return
          loadDemo()
          haptic('medium')
          toast('Sample household loaded.')
        }}>
          <RotateCcw size={22} />
          <span style={{ flex: 1 }}>Try the sample household<small>Five helpers in five languages, for a quick tour</small></span>
        </button>
        <button className="u-item" onClick={() => {
          if (!confirm('Remove everyone and start fresh?')) return
          resetState()
          haptic('medium')
          toast('Fresh start - add your people.')
        }}>
          <RotateCcw size={22} style={{ transform: 'scaleX(-1)' }} />
          <span style={{ flex: 1 }}>Start fresh<small>Remove all people, notes and ledger entries</small></span>
        </button>
        <button className="u-item" onClick={async () => {
          const text = makeBackup()
          try {
            await navigator.clipboard.writeText(text)
            toast('Backup copied. Paste it in WhatsApp to yourself, or in a note.')
          } catch {
            window.prompt('Copy this backup and keep it somewhere safe:', text)
          }
          haptic('success')
        }}>
          <Copy size={22} />
          <span style={{ flex: 1 }}>Copy a backup<small>Everyone, every note and the ledger, as one line of text. No account needed.</small></span>
        </button>
        <button className="u-item" onClick={() => {
          const text = window.prompt('Paste your Unisay backup (it starts with UNISAY1:)')
          if (!text) return
          const r = restoreBackup(text)
          if ('error' in r) { toast(r.error); return }
          haptic('success')
          toast(`Backup restored: ${r.people} ${r.people === 1 ? 'person' : 'people'}.`)
        }}>
          <Upload size={22} />
          <span style={{ flex: 1 }}>Restore from a backup<small>Paste the line you copied. It replaces what is on this phone.</small></span>
        </button>
        <button className="u-item" onClick={() => { setPrefs({ onboarded: false, tipsSeen: false }); onClose() }}>
          <Moon size={22} />
          <span style={{ flex: 1 }}>Show the welcome tour again</span>
        </button>
      </div>

      <p className="u-muted" style={{ textAlign: 'center', fontSize: 13, margin: '24px 0 4px', display: 'flex', justifyContent: 'center', gap: 6, alignItems: 'center' }}>
        <Moon size={13} /> Unisay 2.0 · Speak once. Run the home.
      </p>
    </Sheet>
  )
}
