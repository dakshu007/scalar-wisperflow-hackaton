/**
 * A helper speaks on her own phone (the listen page, her door page): the browser turns it
 * into words in her language. When the phone cannot do that, `works` goes false and the
 * page falls back to a WhatsApp voice note.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { stopPlayback } from '../lib/voice'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any
const recogniser = (): (new () => SR) | undefined => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

export function useDictation(bcp: string) {
  const [words, setWords] = useState('')
  const [hearing, setHearing] = useState(false)
  const [failed, setFailed] = useState(false)
  const rec = useRef<SR | null>(null)
  useEffect(() => () => { try { rec.current?.abort() } catch { /* not listening */ } }, [])

  const toggle = useCallback(() => {
    if (rec.current) { try { rec.current.stop() } catch { /* already stopped */ } return }
    const Recognition = recogniser()
    if (!Recognition) return
    stopPlayback()
    const r = new Recognition()
    let alive = false
    // Some browsers have the recogniser but it never starts: after a while the page goes back to a WhatsApp voice note.
    const watchdog = window.setTimeout(() => {
      if (alive || rec.current !== r) return
      try { r.abort() } catch { /* never started */ }
      rec.current = null
      setHearing(false)
      setFailed(true)
    }, 10_000)
    const over = () => { window.clearTimeout(watchdog); if (rec.current === r) { rec.current = null; setHearing(false) } }
    r.lang = bcp
    r.interimResults = true
    r.continuous = false
    r.onstart = r.onaudiostart = () => { alive = true }
    r.onresult = (e: SR) => {
      alive = true
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += `${e.results[i][0].transcript} `
      setWords(t.trim().slice(0, 600))
    }
    // No microphone, or the phone cannot hear this language.
    r.onerror = (e: SR) => { alive = true; if (e.error !== 'no-speech' && e.error !== 'aborted') setFailed(true) }
    r.onend = over
    try {
      rec.current = r
      r.start()
      setWords('')
      setHearing(true)
    } catch {
      over()
      setFailed(true)
    }
  }, [bcp])

  return { works: Boolean(recogniser()) && !failed, hearing, words, setWords, toggle }
}
