/** Your own face: your photo, or the first letter of your name on the soft blue circle. */
import { useStore } from '../../lib/store'
import { isFace } from '../../lib/photoPick'

export function MyFace({ size = 52, bare }: { size?: number; bare?: boolean }) {
  const name = useStore((s) => s.settings.employerName)
  const photo = useStore((s) => s.settings.photo)
  const inner = isFace(photo) ? <img className="face" src={photo} alt="" draggable={false} /> : (name.trim()[0] ?? 'U').toUpperCase()
  if (bare) return <>{inner}</>
  return <span className="u-avatar-btn u-myface" style={{ width: size, height: size, boxShadow: 'none' }} aria-hidden>{inner}</span>
}
