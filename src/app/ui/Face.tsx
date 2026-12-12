/** Tap a face to give it a photo: for a helper (person sheet, edit form) and for you (Settings). */
import { useState, type ReactNode } from 'react'
import { haptic } from '../../lib/native'
import { pickPhoto } from '../../lib/photoPick'
import { useToast } from './kit'

function CameraMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.4-2h5.6l1.4 2h1.3A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" />
      <circle cx="12" cy="12.5" r="3.4" />
    </svg>
  )
}

/** Wraps a face: tapping it opens the phone's pictures; the small camera says it can be tapped. */
export function FaceButton({ children, label, onPhoto, badge = 26 }: { children: ReactNode; label: string; onPhoto: (photo: string) => void; badge?: number }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <button
      type="button"
      className="u-face-btn"
      aria-label={label}
      disabled={busy}
      onClick={async () => {
        haptic('light')
        setBusy(true)
        try {
          const photo = await pickPhoto()
          if (photo) { onPhoto(photo); haptic('success') }
        } catch {
          toast('That picture could not be used. Try another one.')
        } finally {
          setBusy(false)
        }
      }}
    >
      {children}
      <span className="cam" style={{ width: badge, height: badge }}><CameraMark size={Math.round(badge * 0.56)} /></span>
    </button>
  )
}
