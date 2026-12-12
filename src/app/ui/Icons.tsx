/**
 * Unisay's own icon set: soft, slightly hand-drawn strokes with round ends,
 * drawn on a 24px grid so they sit well next to text.
 */
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number; filled?: boolean }

function Base({ size = 24, children, ...rest }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  )
}

export const IMenu = (p: P) => <Base {...p}><path d="M4.5 7.2c4.6-.3 9.6-.2 15 .1" /><path d="M4.5 12.1c3.6-.2 7.1-.1 10.6.1" /><path d="M4.5 17c4.7-.2 9.8-.1 15 .2" /></Base>
export const IPlus = (p: P) => <Base {...p}><path d="M12.1 4.8c-.2 4.8-.1 9.6.1 14.4" /><path d="M4.8 12.2c4.8-.3 9.6-.2 14.4 0" /></Base>
export const IClose = (p: P) => <Base {...p}><path d="M6.2 6.1c3.9 3.8 7.8 7.8 11.6 11.8" /><path d="M17.9 6.2c-4 3.8-7.9 7.7-11.8 11.7" /></Base>
export const ICheck = (p: P) => <Base {...p}><path d="M5 12.6c1.6 1.5 3.1 3 4.5 4.6 2.9-3.8 6-7.4 9.5-10.7" /></Base>
export const IChevron = (p: P) => <Base {...p}><path d="M9.3 5.8c2.3 2 4.4 4.1 6.2 6.3-1.8 2.2-3.9 4.2-6.2 6.1" /></Base>
export const IBack = (p: P) => <Base {...p}><path d="M14.7 5.8c-2.3 2-4.4 4.1-6.2 6.3 1.8 2.2 3.9 4.2 6.2 6.1" /></Base>
export const ISend = (p: P) => <Base {...p}><path d="M12 19.2c.1-4.7 0-9.4-.1-14" /><path d="M6.4 10.4c1.9-1.9 3.8-3.6 5.6-5.3 1.9 1.6 3.8 3.4 5.6 5.4" /></Base>

export const IMic = (p: P) => (
  <Base {...p}>
    <path d="M12 3.6c1.9 0 3.2 1.4 3.2 3.3v4.8c0 1.9-1.4 3.3-3.2 3.3s-3.2-1.4-3.2-3.3V6.9c0-1.9 1.3-3.3 3.2-3.3z" />
    <path d="M5.9 11.2c.2 3.6 2.8 6.2 6.1 6.2s5.9-2.6 6.1-6.2" />
    <path d="M12 17.6v2.9" />
  </Base>
)
export const IMicOff = (p: P) => (
  <Base {...p}>
    <path d="M15.2 9.6V6.9c0-1.9-1.4-3.3-3.2-3.3-1.4 0-2.5.8-3 2" />
    <path d="M8.8 9.3v2.4c0 1.9 1.4 3.3 3.2 3.3.8 0 1.5-.3 2-.7" />
    <path d="M5.9 11.2c.2 3.6 2.8 6.2 6.1 6.2 1.6 0 3-.6 4.1-1.6M18.1 11.2c0 .6-.1 1.1-.3 1.6" />
    <path d="M12 17.6v2.9" />
    <path d="M4.6 4.4c5 5 10 10.1 14.9 15.2" />
  </Base>
)
/** Talk: three voice bars with a soft swing. */
export const ITalk = (p: P) => <Base {...p}><path d="M4.4 10.6v2.8" /><path d="M8.2 8.1c-.1 2.6 0 5.2.1 7.8" /><path d="M12 5.2c-.1 4.5 0 9 .1 13.6" /><path d="M15.8 8.2c.1 2.5.1 5.1-.1 7.6" /><path d="M19.6 10.7v2.6" /></Base>

export const IHome = ({ filled, ...p }: P) => (
  <Base {...p}>
    <path d="M12 4.3c4.6-.1 8 2.9 8 6.9s-3.5 6.8-8 6.8c-1 0-2-.1-2.9-.4L5.4 19.4c.3-1.4.6-2.6.8-3.7C4.8 14.5 4 12.9 4 11.2c0-4 3.4-6.9 8-6.9z" fill={filled ? 'currentColor' : 'none'} />
  </Base>
)
export const IPeople = ({ filled, ...p }: P) => (
  <Base {...p}>
    <path d="M9.3 4.9c2 0 3.2 1.5 3.2 3.3s-1.3 3.4-3.2 3.4-3.2-1.6-3.2-3.4 1.2-3.3 3.2-3.3z" fill={filled ? 'currentColor' : 'none'} />
    <path d="M3.6 18.9c.4-3.3 2.8-5.4 5.7-5.4s5.4 2.1 5.7 5.4" />
    <path d="M15.6 5.4c1.6.3 2.6 1.6 2.6 3.1 0 1.6-1 2.8-2.5 3.1" />
    <path d="M17 13.9c2.1.5 3.4 2.2 3.6 4.7" />
  </Base>
)
export const ILedger = ({ filled, ...p }: P) => (
  <Base {...p}>
    <path d="M4.2 6c2.9-1.1 5.6-.9 7.8.6v13c-2.3-1.4-4.9-1.6-7.8-.6V6z" fill={filled ? 'currentColor' : 'none'} />
    <path d="M19.8 6c-2.9-1.1-5.6-.9-7.8.6v13c2.3-1.4 4.9-1.6 7.8-.6V6z" />
  </Base>
)
/** A speech bubble with a spark: the Ask tab. */
export const IAsk = ({ filled, ...p }: P) => (
  <Base {...p}>
    <path d="M12 4.4c4.5 0 7.9 2.8 7.9 6.6s-3.4 6.6-7.9 6.6c-.9 0-1.8-.1-2.6-.3l-3.9 2.2.9-3.5C5 14.8 4.1 13 4.1 11c0-3.8 3.4-6.6 7.9-6.6z" fill={filled ? 'currentColor' : 'none'} />
    <path d="M12 7.6c.3 1.9 1.2 2.9 3.2 3.3-2 .4-2.9 1.4-3.2 3.4-.3-2-1.2-3-3.2-3.4 2-.4 2.9-1.4 3.2-3.3z" stroke={filled ? 'var(--bubble, #fff)' : 'currentColor'} fill={filled ? 'var(--bubble, #fff)' : 'none'} strokeWidth={filled ? 1 : 1.5} />
  </Base>
)
/** A helper's phone that speaks: a small speech bubble on its screen, and its voice going out. */
export const IPhone = (p: P) => (
  <Base {...p}>
    <path d="M6.9 3.6h3.9c1.4 0 2.5 1.1 2.5 2.5v11.8c0 1.4-1.1 2.5-2.5 2.5H6.9c-1.4 0-2.5-1.1-2.5-2.5V6.1c0-1.4 1.1-2.5 2.5-2.5z" />
    <path d="M7.6 8.3h2.6c.6 0 1 .4 1 1v1.4c0 .6-.4 1-1 1H8.9l-1.3 1.1v-1.1c-.5-.1-.8-.5-.8-1V9.3c0-.6.4-1 .8-1z" />
    <path d="M8.2 17.2h1.4" />
    <path d="M16 9.4c.8 1.6.8 3.6 0 5.2" />
    <path d="M18.7 7.4c1.5 2.8 1.5 6.4 0 9.2" />
  </Base>
)
export const IPlay = ({ size = 24, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}><path d="M8.2 5.6c-.6-.4-1.4 0-1.4.8v11.2c0 .8.8 1.2 1.4.8l8.6-5.6c.6-.4.6-1.2 0-1.6L8.2 5.6z" fill="currentColor" /></svg>
)
export const IPause = ({ size = 24, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}><rect x="6.5" y="5.5" width="3.8" height="13" rx="1.6" fill="currentColor" /><rect x="13.7" y="5.5" width="3.8" height="13" rx="1.6" fill="currentColor" /></svg>
)
export const IStop = ({ size = 24, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}><rect x="6" y="6" width="12" height="12" rx="3.4" fill="currentColor" /></svg>
)
export const IPencil = (p: P) => <Base {...p}><path d="M15.4 5.1c1-.9 2.4-.8 3.3.2.9 1 .8 2.3-.2 3.2L9 17.9l-4.2 1.3 1.2-4.3 9.4-9.8z" /><path d="M13.6 7c1.2.9 2.3 2 3.3 3.2" /></Base>
export const ITrash = (p: P) => <Base {...p}><path d="M4.8 7.1c4.8-.3 9.6-.3 14.4 0" /><path d="M9.6 7V5.5c0-.7.5-1.2 1.2-1.2h2.4c.7 0 1.2.5 1.2 1.2V7" /><path d="M6.6 7.4l.9 11.1c.1.8.7 1.3 1.5 1.3h6c.8 0 1.4-.5 1.5-1.3l.9-11.1" /></Base>
export const IBasket = (p: P) => <Base {...p}><path d="M3.8 10.3c5.5-.3 10.9-.3 16.4 0l-1.6 7.6c-.2.9-.9 1.5-1.8 1.5H7.2c-.9 0-1.6-.6-1.8-1.5L3.8 10.3z" /><path d="M7.7 10.2l3-5.4M16.3 10.2l-3-5.4" /><path d="M9.6 13.6v2.6M14.4 13.6v2.6" /></Base>
export const ISpark = (p: P) => <Base {...p}><path d="M12 4c.6 3.4 2.2 5.4 5.9 6.1-3.6.7-5.3 2.7-5.9 6.2-.6-3.5-2.3-5.5-5.9-6.2C9.8 9.4 11.4 7.4 12 4z" /><path d="M18.6 15.8c.2 1.2.8 1.9 2 2.1-1.2.2-1.8.9-2 2.1-.2-1.2-.8-1.9-2-2.1 1.2-.2 1.8-.9 2-2.1z" /></Base>
export const IKey = (p: P) => <Base {...p}><path d="M8.6 10.9c2.2 0 3.6 1.5 3.6 3.6s-1.6 3.7-3.6 3.7S5 16.6 5 14.5s1.5-3.6 3.6-3.6z" /><path d="M11.3 12c2.6-2.5 5-4.9 7.4-7.4" /><path d="M16.2 7.1l2 2M14.4 8.9l1.6 1.6" /></Base>
export const IShare = (p: P) => <Base {...p}><path d="M12 14.6c0-3.4 0-6.8-.1-10.2" /><path d="M8.4 7.6c1.2-1.2 2.4-2.3 3.6-3.4 1.2 1 2.4 2.2 3.6 3.4" /><path d="M7.4 11H6.6c-.9 0-1.6.7-1.6 1.6v5.6c0 .9.7 1.6 1.6 1.6h10.8c.9 0 1.6-.7 1.6-1.6v-5.6c0-.9-.7-1.6-1.6-1.6h-.8" /></Base>
export const IWallet = (p: P) => <Base {...p}><path d="M4.4 7.6c0-1 .8-1.8 1.8-1.8h11.6c1 0 1.8.8 1.8 1.8v9c0 1-.8 1.8-1.8 1.8H6.2c-1 0-1.8-.8-1.8-1.8v-9z" /><path d="M15.4 11.2h4.2v3h-4.2c-.8 0-1.5-.7-1.5-1.5s.7-1.5 1.5-1.5z" /></Base>
export const ISpeaker = (p: P) => <Base {...p}><path d="M4.6 9.8h3l4.2-3.6v11.6l-4.2-3.6h-3c-.5 0-.9-.4-.9-.9V10.7c0-.5.4-.9.9-.9z" /><path d="M15.2 9.3c1.5 1.6 1.5 3.8 0 5.4" /><path d="M17.8 6.9c2.7 2.9 2.7 7.3 0 10.2" /></Base>
export const IMessage = (p: P) => <Base {...p}><path d="M12 4.6c4.3 0 7.4 2.7 7.4 6.3S16.3 17.2 12 17.2c-.9 0-1.8-.1-2.6-.3l-3.7 2.3.8-3.4c-1.2-1.2-1.9-2.6-1.9-4.4 0-3.6 3.1-6.3 7.4-6.3z" /></Base>
export const IReceipt = (p: P) => <Base {...p}><path d="M6.2 3.9h11.6v16.2l-2.3-1.4-2.3 1.4-1.4-1.1-1.4 1.1-2.1-1.4-2.1 1.4V3.9z" /><path d="M9 8.4h6M9 11.6h6M9 14.8h3.6" /></Base>
export const ISettings = (p: P) => <Base {...p}><path d="M12 8.9c1.8 0 3.1 1.3 3.1 3.1s-1.3 3.1-3.1 3.1-3.1-1.3-3.1-3.1 1.3-3.1 3.1-3.1z" /><path d="M12 3.6l1.6 2.1 2.6-.5.6 2.6 2.4 1.2-1 2.4 1 2.4-2.4 1.2-.6 2.6-2.6-.5L12 20.4l-1.6-2.1-2.6.5-.6-2.6-2.4-1.2 1-2.4-1-2.4 2.4-1.2.6-2.6 2.6.5L12 3.6z" /></Base>

/* ---------- Jobs at home ---------- */
export const ICook = (p: P) => <Base {...p}><path d="M5 11.2c4.6-.3 9.4-.3 14 0" /><path d="M6 11.3l.7 6.4c.1.9.8 1.5 1.7 1.5h7.2c.9 0 1.6-.6 1.7-1.5l.7-6.4" /><path d="M19 12.6c1 .1 1.7.5 1.9 1.1" /><path d="M9.4 8.4c-.6-.9-.6-1.8 0-2.7.6-.9.6-1.8 0-2.6M12.6 8.4c-.6-.9-.6-1.8 0-2.7.6-.9.6-1.8 0-2.6" /></Base>
export const IBroom = (p: P) => <Base {...p}><path d="M17.8 3.9c-2.2 3.1-4.2 6.1-5.8 9" /><path d="M8.3 12.2c2.3-.3 4.6.6 5.9 2.4-1.2 2.8-3.4 4.9-6.6 5.8-.9-.6-1.8-1.3-2.6-2.1 1.6-1.4 2.8-3.4 3.3-6.1z" /><path d="M8.7 17.8c.8-.7 1.5-1.6 2-2.6" /></Base>
export const IMilk = (p: P) => <Base {...p}><path d="M9.4 3.6h5.2v2.6l2.3 3.2c.3.4.4.9.4 1.4v8.4c0 .9-.7 1.6-1.6 1.6H8.3c-.9 0-1.6-.7-1.6-1.6v-8.4c0-.5.1-1 .4-1.4l2.3-3.2V3.6z" /><path d="M6.9 12.6c3.4-.8 6.8.8 10.2 0" /></Base>
export const IPaper = (p: P) => <Base {...p}><path d="M5.2 5.6h11.2v12.2c0 1 .8 1.7 1.7 1.7H6.9c-1 0-1.7-.8-1.7-1.7V5.6z" /><path d="M16.4 9.6h2.4v8.2c0 1-.7 1.7-1.7 1.7" /><path d="M8 9h5.6M8 12.2h5.6M8 15.4h3.6" /></Base>
export const IIron = (p: P) => <Base {...p}><path d="M3.8 16.9c.2-4 3.1-6.7 7-6.7h5.6c1.6 0 2.8-.9 3.4-2.3" /><path d="M3.8 16.9h16.4v-3.6c0-1.7-1.3-3.1-3.1-3.1" /><path d="M8.2 13.6h.1M11.4 13.6h.1" /></Base>
export const ICar = (p: P) => <Base {...p}><path d="M4.4 15.6v-3.2l1.8-4.4c.3-.7.9-1.1 1.6-1.1h8.4c.7 0 1.3.4 1.6 1.1l1.8 4.4v3.2" /><path d="M3.6 15.6h16.8v2c0 .5-.4.9-.9.9H4.5c-.5 0-.9-.4-.9-.9v-2z" /><path d="M7.6 15.6v.1M16.4 15.6v.1M5.6 12h12.8" /></Base>
export const IUser = (p: P) => <Base {...p}><path d="M12 4.6c2.1 0 3.6 1.6 3.6 3.6s-1.5 3.7-3.6 3.7-3.6-1.7-3.6-3.7 1.5-3.6 3.6-3.6z" /><path d="M5.4 19.6c.5-3.6 3.3-5.9 6.6-5.9s6.1 2.3 6.6 5.9" /></Base>

/**
 * The WhatsApp mark: the speech bubble with the handset cut out of it, as one solid shape.
 * It is filled, not stroked, so it stays crisp at 15 px next to text and at 22 px in a button.
 */
export const IHeart = (p: P) => <Base {...p}><path d="M12 19.4c-3.3-2.5-7.4-5.6-7.5-9.6-.1-2.5 1.7-4.4 4-4.4 1.5 0 2.7.8 3.5 2 .8-1.2 2-2 3.5-2 2.3 0 4.1 1.9 4 4.4-.1 4-4.2 7.1-7.5 9.6z" /></Base>
export const IDoor = (p: P) => <Base {...p}><path d="M6.6 20.2c-.1-5.2-.1-10.3 0-15.2 3.6-.4 7.2-.4 10.8 0 .1 4.9.1 10 0 15.2" /><path d="M4.4 20.3c5.1-.2 10.2-.2 15.2 0" /><path d="M14.3 12.3v.4" /></Base>
export const ITalkTwo = (p: P) => <Base {...p}><path d="M4.2 5.6c3-.3 6-.3 9 0 .2 2.3.2 4.5 0 6.8-1.7.1-3.4.2-5.1.2l-3.1 2.6c0-.9-.1-1.8-.2-2.7-.2 0-.4 0-.6-.1-.2-2.3-.2-4.5 0-6.8z" /><path d="M16 9.3c1.3 0 2.6.1 3.9.2.2 2.1.2 4.3 0 6.4-.2.1-.4.1-.6.1-.1.9-.2 1.8-.2 2.7l-3-2.5c-1.5 0-3 0-4.5-.2" /></Base>
export const IBook = (p: P) => <Base {...p}><path d="M5.2 5.1c2.3-.5 4.6-.2 6.8 1 2.2-1.2 4.5-1.5 6.8-1 .1 4.4.1 8.8 0 13.2-2.3-.5-4.6-.2-6.8 1-2.2-1.2-4.5-1.5-6.8-1-.1-4.4-.1-8.8 0-13.2z" /><path d="M12 6.3v12.8" /></Base>
export const ICamera = (p: P) => <Base {...p}><path d="M4.3 8.4c1.2-.1 2.4-.2 3.6-.2l1.3-2.1c1.9-.1 3.7-.1 5.6 0l1.3 2.1c1.2 0 2.4.1 3.6.2.2 3.3.2 6.6 0 9.9-5.1.3-10.3.3-15.4 0-.2-3.3-.2-6.6 0-9.9z" /><path d="M12 16.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2z" /></Base>
export const IWhatsApp = ({ size = 24, filled: _filled, strokeWidth: _stroke, ...rest }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...rest}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
)
