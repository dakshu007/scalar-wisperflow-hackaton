/** One person: today, this month, recent notes, their phone, and edit. */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IBook, IDoor, IHeart, IMic, ITalkTwo as ITalk, IPencil as Pencil, IPhone as Smartphone, ITrash as Trash2, IWhatsApp } from '../ui/Icons'
import { setState, uid, useStore } from '../../lib/store'
import type { Helper, Lang, PayRule } from '../../lib/types'
import { LANGS, composeMessage, langStyle } from '../../lib/i18n'
import { cleanJob, jobLabel, rememberJob } from '../../lib/jobs'
import { JobPicker } from '../ui/JobPicker'
import { sendDrafts } from '../../lib/actions'
import { recordVoices } from '../../lib/voice'
import { asAudio, receiveReply, receiveVoiceReply } from '../../lib/reply'
import { computeBill, todayStatus } from '../../lib/ledger'
import { today } from '../../lib/dates'
import { haptic } from '../../lib/native'
import { HELPER_COLORS } from '../../lib/seed'
import { defaultPay } from '../../lib/people'
import { Avatar, PlayButton, Segmented, Sheet, useToast } from '../ui/kit'
import { FaceButton } from '../ui/Face'
import { useWhatsApp } from '../ui/WhatsApp'
import { prettyPhone, waNumber, waUrl } from '../../lib/whatsapp'
import { doorWaText } from '../../lib/door'
import { wordOfDay } from '../../lib/words'
import { nextFestivalFor } from '../../lib/festivals'
import { houseGuide } from '../../lib/memory'
import { useFlow } from '../flow/Flow'
import { TalkPanel } from './TalkPanel'
import { hearLanguage } from '../../lib/hearLang'
import { useAI } from '../../lib/brain'
import { usePrefs } from '../../lib/prefs'


export function payLabel(p: PayRule) {
  if (p.kind === 'monthly') return `₹${p.amount.toLocaleString('en-IN')} a month`
  if (p.kind === 'perUnit') return `${p.defaultQty} ${p.unit} a day × ₹${p.unitPrice}`
  return `₹${p.rate} per ${p.unit === 'clothes' ? 'piece' : p.unit.replace(/s$/, '')}`
}

function HelperForm({ initial, onSave, onCancel }: { initial?: Helper; onSave: (h: Helper) => void; onCancel: () => void }) {
  const others = useStore((s) => s.helpers).filter((x) => x.id !== initial?.id)
  const [h, setH] = useState<Helper>(initial ?? { id: '', name: '', role: 'maid', lang: 'hi', pay: defaultPay('maid'), color: HELPER_COLORS[Math.floor(Math.random() * HELPER_COLORS.length)], upi: '', phone: '' })
  const phoneOk = !h.phone?.trim() || Boolean(waNumber(h.phone))
  // Two people with the same name cannot be told apart when you speak.
  const twin = others.some((x) => x.name.trim().toLowerCase() === h.name.trim().toLowerCase())
  const num = (v: string) => Math.max(0, Number(v) || 0)
  const p = h.pay
  // A custom job needs a name before it can be saved.
  const jobOk = !h.job || Boolean(h.job.label.trim())
  // "Which language does she speak at home?": she says a few words and Unisay sets it (needs the voice key).
  const canHear = Boolean(useAI().voice?.key) && !usePrefs().localOnly
  const [hearing, setHearing] = useState(false)
  const [heardNote, setHeardNote] = useState('')
  const hear = () => {
    if (hearing) return
    setHearing(true)
    setHeardNote('')
    hearLanguage()
      .then((r) => {
        if (r.lang) { setH((x) => ({ ...x, lang: r.lang! })); setHeardNote(`That sounded like ${LANGS[r.lang].name}. Change it if that is wrong.`); haptic('success') }
        else setHeardNote('I could not tell. Pick the language from the list.')
      })
      .catch((e: Error) => setHeardNote(e.message || 'That did not work. Pick the language from the list.'))
      .finally(() => setHearing(false))
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!h.name.trim() || !phoneOk || twin || !jobOk) return
        const id = initial?.id ?? (h.name.trim().toLowerCase().replace(/[^a-z]/g, '') || uid()) + (initial ? '' : `-${uid().slice(0, 3)}`)
        onSave({ ...h, name: h.name.trim(), phone: h.phone?.trim() || undefined, job: h.job ? cleanJob(h.job.label, h.job.emoji) : undefined, id })
      }}
      style={{ display: 'grid', gap: 14 }}
    >
      <div className="u-face-row">
        <FaceButton label={h.photo ? 'Change the photo' : 'Add a photo'} onPhoto={(photo) => setH((x) => ({ ...x, photo }))} badge={22}>
          <Avatar helper={{ ...h, name: h.name || '?' }} size={60} />
        </FaceButton>
        <div>
          <b>{h.photo ? 'Photo added' : 'Add a photo'}</b>
          <small>{h.photo ? 'Tap the picture to change it.' : 'Optional. Tap the circle to pick one from your phone.'}</small>
        </div>
        {h.photo && <button type="button" className="u-chip" onClick={() => { haptic('light'); setH((x) => ({ ...x, photo: undefined })) }}>Remove photo</button>}
      </div>
      <label className="u-field">Name<input value={h.name} maxLength={30} onChange={(e) => setH({ ...h, name: e.target.value })} placeholder="e.g. Kamala" autoFocus={!initial} />
        {twin && <small className="u-hint bad">You already have a {h.name.trim()}. Add a second name, like “{h.name.trim()} Devi”, so Unisay can tell them apart.</small>}
      </label>
      <JobPicker role={h.role} job={h.job} onChange={(role, job) => setH({ ...h, role, job, pay: initial || role === h.role ? h.pay : defaultPay(role) })} />
      <label className="u-field">Hears messages in
        <select value={h.lang} onChange={(e) => setH({ ...h, lang: e.target.value as Lang })}>
          {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v.native} - {v.name}</option>)}
        </select>
        {canHear && (
          <button type="button" className="u-hear-lang" onClick={hear} disabled={hearing}>
            <IMic size={16} /> {hearing ? 'Listening for 6 seconds: ask them to say a few words...' : 'Not sure? Let them say a few words'}
          </button>
        )}
        {heardNote && <small className="u-hint" role="status">{heardNote}</small>}
      </label>
      <label className="u-field">WhatsApp number
        <input type="tel" inputMode="tel" autoComplete="off" value={h.phone ?? ''} onChange={(e) => setH({ ...h, phone: e.target.value })} placeholder="98765 43210" aria-describedby="u-phone-hint" />
        <small id="u-phone-hint" className={`u-hint${phoneOk ? '' : ' bad'}`}>
          {phoneOk ? 'Optional. Notes reach their own phone on WhatsApp, with a tap-to-listen link.' : 'Type the 10-digit mobile number, or include the country code.'}
        </small>
      </label>
      <div className="u-field">Pay
        <div style={{ marginTop: 6 }}>
          <Segmented
            label="Pay rule"
            value={p.kind}
            onChange={(k) => setH({ ...h, pay: k === 'monthly' ? { kind: 'monthly', amount: 5000 } : k === 'perUnit' ? { kind: 'perUnit', unitPrice: 30, defaultQty: 1, unit: 'packets' } : { kind: 'perItem', rate: 10, unit: 'clothes' } })}
            options={[{ value: 'monthly', label: 'Monthly' }, { value: 'perUnit', label: 'Daily' }, { value: 'perItem', label: 'Per item' }]}
          />
        </div>
      </div>
      {p.kind === 'monthly' && <label className="u-field">Salary (₹ a month)<input inputMode="numeric" value={p.amount} onChange={(e) => setH({ ...h, pay: { ...p, amount: num(e.target.value) } })} /></label>}
      {p.kind === 'perUnit' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <label className="u-field">Per day<input inputMode="numeric" value={p.defaultQty} onChange={(e) => setH({ ...h, pay: { ...p, defaultQty: num(e.target.value) } })} /></label>
          <label className="u-field">Unit<input value={p.unit} onChange={(e) => setH({ ...h, pay: { ...p, unit: e.target.value } })} /></label>
          <label className="u-field">₹ each<input inputMode="numeric" value={p.unitPrice} onChange={(e) => setH({ ...h, pay: { ...p, unitPrice: num(e.target.value) } })} /></label>
        </div>
      )}
      {p.kind === 'perItem' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label className="u-field">₹ per item<input inputMode="numeric" value={p.rate} onChange={(e) => setH({ ...h, pay: { ...p, rate: num(e.target.value) } })} /></label>
          <label className="u-field">Item<input value={p.unit} onChange={(e) => setH({ ...h, pay: { ...p, unit: e.target.value } })} /></label>
        </div>
      )}
      <label className="u-field">UPI ID<input value={h.upi ?? ''} onChange={(e) => setH({ ...h, upi: e.target.value })} placeholder="name@upi" autoCapitalize="none" /></label>
      <div className="u-row" style={{ gap: 10, marginTop: 4 }}>
        <button className="u-btn primary" style={{ flex: 1 }} disabled={!h.name.trim() || !phoneOk || twin || !jobOk}>{initial ? 'Save' : 'Add to household'}</button>
        <button type="button" className="u-btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export function HelperSheet({ helper, adding, onClose }: { helper: Helper | null; adding?: boolean; onClose: () => void }) {
  const messages = useStore((s) => s.messages)
  const ledger = useStore((s) => s.ledger)
  const ownNumber = useStore((s) => Boolean(waNumber(s.settings.phone)))
  const live = useStore((s) => s.helpers.find((h) => h.id === helper?.id)) ?? helper
  const [editing, setEditing] = useState(false)
  const [talking, setTalking] = useState(false)
  const memory = useStore((s) => s.settings.memory)
  const everyone = useStore((s) => s.helpers)
  const flow = useFlow()
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const nav = useNavigate()
  const toast = useToast()
  const wa = useWhatsApp()
  useEffect(() => { setEditing(false); setTalking(false); setReply('') }, [helper?.id])

  const t = today()
  const bill = useMemo(() => (live ? computeBill(live, ledger, t.getFullYear(), t.getMonth(), false) : null), [live, ledger, t])
  const recent = useMemo(() => messages.filter((m) => m.helperId === live?.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 4), [messages, live])
  const open = Boolean(helper) || Boolean(adding)

  if (adding) {
    return (
      <Sheet open={open} onClose={onClose} label="Add a person" title="Add a person">
        <HelperForm
          onCancel={onClose}
          onSave={(h) => {
            setState((s) => rememberJob({ ...s, helpers: [...s.helpers, h] }, h.job))
            haptic('success')
            toast(`${h.name} joined your household.`)
            onClose()
          }}
        />
      </Sheet>
    )
  }

  const last = recent.find((m) => m.from === 'employer')
  const word = live ? wordOfDay(live.lang) : null
  const festival = live ? nextFestivalFor(live) : ''
  const st = live ? todayStatus(live, ledger) : null
  return (
    <Sheet open={open} onClose={onClose} label={live?.name ?? 'Person'} title={editing ? 'Edit' : talking && live ? `Talk with ${live.name}` : ''} action={talking ? <button className="u-done" onClick={() => setTalking(false)}>Back</button> : undefined}>
      {live && (talking ? (
        <TalkPanel helper={live} onDone={() => { setTalking(false); onClose() }} />
      ) : editing ? (
        <HelperForm
          initial={live}
          onCancel={() => setEditing(false)}
          onSave={(h) => {
            setState((s) => rememberJob({ ...s, helpers: s.helpers.map((x) => (x.id === live.id ? h : x)) }, h.job))
            haptic('success')
            setEditing(false)
          }}
        />
      ) : (
        <>
          <div style={{ textAlign: 'center', paddingTop: 6 }}>
            <FaceButton label={live.photo ? `Change the photo of ${live.name}` : `Add a photo of ${live.name}`} onPhoto={(photo) => setState((s) => ({ ...s, helpers: s.helpers.map((x) => (x.id === live.id ? { ...x, photo } : x)) }))}>
              <Avatar helper={live} size={88} ring={st?.tone === 'off' ? 'off' : 'ok'} />
            </FaceButton>
            <h2 style={{ fontSize: 28, fontWeight: 500, margin: '12px 0 2px' }}>{live.name}</h2>
            <p className="u-muted" style={{ margin: 0 }}>{jobLabel(live)} · hears <span style={langStyle(live.lang)}>{LANGS[live.lang].native}</span></p>
            {/* Today's status and the WhatsApp number sit on one centred row, the same height. */}
            <div className="u-person-tags">
              {st && <span className={`u-pill ${st.tone}`}>{st.label}</span>}
              <button className="u-phone-line" onClick={() => { haptic('tick'); setEditing(true) }}>
                <IWhatsApp size={15} /> {waNumber(live.phone) ? prettyPhone(live.phone) : 'Add WhatsApp number'}
              </button>
            </div>
          </div>

          {(word || festival) && (
            <div className="u-person-know">
              {word && (
                <p>
                  <PlayButton text={word.native} lang={live.lang} size={32} soft />
                  <span>A word in {LANGS[live.lang].name} today: <b style={langStyle(live.lang)}>{word.native}</b> ({word.say}) means "{word.means}".</span>
                </p>
              )}
              {festival && <p><span aria-hidden="true" className="emoji">🪔</span><span>{festival}</span></p>}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 20 }}>
            <button className="u-card" style={{ padding: '14px 6px', display: 'grid', placeItems: 'center', gap: 6, fontSize: 14 }} onClick={() => { haptic('light'); onClose(); nav(`/h/${live.id}`) }}>
              <Smartphone size={22} /> Their phone
            </button>
            {last ? (
              <button className="u-card u-wa-card" style={{ padding: '14px 6px', display: 'grid', placeItems: 'center', gap: 6, fontSize: 14 }} onClick={() => void wa.send(last, live)}>
                <IWhatsApp size={22} /> {last.wa ? 'Send again' : 'WhatsApp'}
              </button>
            ) : (
              <a className="u-card u-wa-card" style={{ padding: '14px 6px', display: 'grid', placeItems: 'center', gap: 6, fontSize: 14, textDecoration: 'none' }}
                href={waUrl(waNumber(live.phone), '')} target="_blank" rel="noreferrer" onClick={() => haptic('light')}>
                <IWhatsApp size={22} /> WhatsApp
              </a>
            )}
            <button className="u-card" style={{ padding: '14px 6px', display: 'grid', placeItems: 'center', gap: 6, fontSize: 14 }} onClick={() => { haptic('tick'); setEditing(true) }}>
              <Pencil size={22} /> Edit
            </button>
          </div>

          {/* Kindness and her own way in: a thank-you in her language, and the link she can open any time to speak first. */}
          <div className="u-person-more">
            <button className="u-card" onClick={() => {
              haptic('success')
              const action = { type: 'note' as const, noteKey: 'thanks' as const, dates: [] }
              const ids = sendDrafts([{ helperId: live.id, actions: [action], en: composeMessage(live, [action], 'en'), native: composeMessage(live, [action], live.lang), confidence: 1, translated: 'template' }], `Thank ${live.name}`)
              void recordVoices(ids.messageIds)
              toast(`Thank-you ready for ${live.name}, in ${LANGS[live.lang].name}. Tap WhatsApp to send it.`)
            }}>
              <IHeart size={20} /> Say thank you
            </button>
            <a className="u-card" href={waUrl(waNumber(live.phone), doorWaText(live))} target="_blank" rel="noreferrer" onClick={() => haptic('light')}>
              <IDoor size={20} /> Send {live.name}'s link
            </a>
            <button className="u-card" onClick={() => { haptic('light'); setTalking(true) }}>
              <ITalk size={20} /> Talk together
            </button>
            <button className="u-card" onClick={() => {
              const text = houseGuide(live, memory ?? [], everyone)
              if (!text) { toast('Nothing to tell yet. Say things like "Remember that we are vegetarian" and they go into the guide.', { ms: 5200 }); return }
              haptic('light')
              onClose()
              setTimeout(() => flow.review([{ helperId: live.id, actions: [{ type: 'note', dates: [] }], en: text, native: live.lang === 'en' ? text : '', confidence: 1, translated: live.lang === 'en' ? 'template' : undefined }], `House guide for ${live.name}`), 280)
            }}>
              <IBook size={20} /> House guide
            </button>
          </div>
          <small className="u-hint" style={{ textAlign: 'center' }}>The link lets {live.name} tell you something first: by voice, or with six picture buttons.{ownNumber ? '' : ' Add your WhatsApp number in Settings so it comes straight to you.'}</small>

          {/* Consent first: a new helper hears what Unisay is, in their language, and that they can say no. */}
          {!recent.some((m) => m.from === 'employer' && m.actions?.some((a) => a.noteKey === 'intro')) && (
            <button className="u-card u-intro-card" onClick={() => {
              haptic('light')
              const action = { type: 'note' as const, noteKey: 'intro' as const, dates: [] }
              const ids = sendDrafts([{ helperId: live.id, actions: [action], en: composeMessage(live, [action], 'en'), native: composeMessage(live, [action], live.lang), confidence: 1, translated: 'template' }], 'Introduce Unisay')
              void recordVoices(ids.messageIds)
              toast(`Introduction ready for ${live.name}. Tap WhatsApp to send it to ${live.name}'s phone.`)
            }}>
              <b>Introduce Unisay to {live.name}</b>
              <span>One short note in {LANGS[live.lang].name}: what Unisay is, how to reply by voice, and that saying no is fine.</span>
            </button>
          )}

          <p className="u-group-label">This month so far</p>
          <div className="u-list">
            <div className="u-item" style={{ cursor: 'default' }}>
              <span style={{ flex: 1 }}>{payLabel(live.pay)}<small>{bill && (live.pay.kind === 'monthly' ? `${bill.work} paid days · ${bill.unpaidLeave} unpaid` : `${bill.work} ${'unit' in live.pay ? live.pay.unit : ''}`)}{bill?.advance ? ` · ₹${bill.advance} advance` : ''}</small></span>
              <span style={{ fontSize: 22, fontWeight: 500 }}>₹{bill?.total.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {recent.length > 0 && (
            <>
              <p className="u-group-label">Recent</p>
              <div className="u-list">
                {recent.map((m) => (
                  <div key={m.id} className="u-item" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                    <PlayButton text={m.native} lang={m.nativeLang} audio={m.audio} size={36} soft={m.from === 'employer'} />
                    <span style={{ flex: 1, fontSize: 15 }}>
                      {m.from === 'helper' ? `${live.name}: ` : ''}{m.en}
                      <small>{new Date(m.createdAt).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}{m.from === 'employer' && m.heard ? ' · heard' : ''}{m.from === 'employer' && m.wa ? ' · on WhatsApp' : ''}{m.from === 'employer' && m.understood === 'yes' ? ' · understood' : ''}{m.from === 'employer' && m.understood === 'check' ? ' · check the reply' : ''}</small>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          <p className="u-group-label">Got a reply on WhatsApp?</p>
          <form className="u-reply-box" onSubmit={(e) => {
            e.preventDefault()
            if (!reply.trim() || busy) return
            setBusy(true)
            void receiveReply(reply, live).then(() => {
              setBusy(false)
              setReply('')
              haptic('success')
              toast(`${live.name}'s reply is in your chat, in English.`)
            })
          }}>
            <textarea rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Paste or type what ${live.name} said, in any language`} aria-label={`Reply from ${live.name}`} />
            <button className="u-btn primary" disabled={!reply.trim() || busy}>{busy ? 'Reading...' : 'Add reply'}</button>
          </form>

          {/* She answered with a voice note: Unisay turns it into words, then into English. */}
          <label className={`u-btn ghost block u-voicenote${voiceBusy ? ' off' : ''}`}>
            <IMic size={18} /> {voiceBusy ? 'Listening to the voice note...' : `Add ${live.name}'s voice note`}
            <input type="file" accept="audio/*,.opus,.ogg,.oga,.m4a,.mp3,.amr,.wav" hidden disabled={voiceBusy} aria-label={`Voice note from ${live.name}`} onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file || voiceBusy) return
              setVoiceBusy(true)
              setVoiceError('')
              receiveVoiceReply(asAudio(file, file.name), live)
                .then(() => { haptic('success'); toast(`${live.name}'s voice note is in your chat, in English.`) })
                .catch((err: Error) => setVoiceError(err.message || 'That voice note could not be read.'))
                .finally(() => setVoiceBusy(false))
            }} />
          </label>
          {voiceError && <p className="u-hint bad" role="alert">{voiceError}</p>}
          <small className="u-hint">On Android you can also hold the message in WhatsApp, tap Share and pick Unisay.</small>

          <button className="u-btn ghost block" style={{ marginTop: 22, color: 'var(--warm-ink)' }} onClick={() => {
            if (!confirm(`Remove ${live.name} from your household?`)) return
            setState((s) => ({ ...s, helpers: s.helpers.filter((x) => x.id !== live.id), messages: s.messages.filter((m) => m.helperId !== live.id), ledger: s.ledger.filter((e) => e.helperId !== live.id) }))
            haptic('medium')
            onClose()
          }}>
            <Trash2 size={17} /> Remove {live.name}
          </button>
        </>
      ))}
    </Sheet>
  )
}
