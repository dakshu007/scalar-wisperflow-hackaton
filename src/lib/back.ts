/**
 * Android back button / back swipe:
 *   1. close the top-most open layer (sheet, talk panel, drawer)
 *   2. from People or Ledger, go to Home
 *   3. on Home, the first back asks, the second quits
 */
import { App } from '@capacitor/app'
import { isAndroid } from './native'

const stack: (() => void)[] = []
let handler: (() => boolean) | null = null

/** Register a layer while it is open; returns the cleanup to call when it closes. */
export function pushLayer(close: () => void) {
  stack.push(close)
  return () => {
    const i = stack.lastIndexOf(close)
    if (i >= 0) stack.splice(i, 1)
  }
}

/** The app shell decides what “back” means for its screens. Return true when handled. */
export function setBackHandler(fn: (() => boolean) | null) {
  handler = fn
}

export function exitApp() {
  if (isAndroid) void App.exitApp()
}

if (isAndroid) {
  void App.addListener('backButton', ({ canGoBack }) => {
    const top = stack[stack.length - 1]
    if (top) return top()
    if (handler?.()) return
    if (canGoBack) window.history.back()
    else void App.minimizeApp()
  })
}
