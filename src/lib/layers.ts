/**
 * Which overlay is open, so the page behind can react (shrink for a sheet,
 * slide aside for the drawer). Overlays render into #u-layers, outside the page.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const counts = { sheet: 0, drawer: 0 }

function apply() {
  const root = document.querySelector('.u')
  if (!root) return
  const layer = counts.drawer ? 'drawer' : counts.sheet ? 'sheet' : ''
  if (layer) root.setAttribute('data-layer', layer)
  else root.removeAttribute('data-layer')
}

/** Mark a layer as open while `on` is true. */
export function useLayer(kind: keyof typeof counts, on: boolean) {
  useEffect(() => {
    if (!on) return
    counts[kind]++
    apply()
    return () => {
      counts[kind]--
      apply()
    }
  }, [kind, on])
}

export function Layer({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(() => document.getElementById('u-layers'))
  useEffect(() => {
    if (!host) setHost(document.getElementById('u-layers'))
  }, [host])
  return host ? createPortal(children, host) : null
}

export function pageEl(): HTMLElement | Window {
  return document.getElementById('u-page') ?? window
}

export function scrollPageTop(smooth = false) {
  pageEl().scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
}
