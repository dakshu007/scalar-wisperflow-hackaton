/**
 * Android back button: closes the top-most open layer (sheet, talk screen)
 * before navigating back, and leaves the app from the home screen.
 */
import { App } from '@capacitor/app'
import { isAndroid } from './native'

const stack: (() => void)[] = []

/** Register a layer while it is open; returns the cleanup to call when it closes. */
export function pushLayer(close: () => void) {
  stack.push(close)
  return () => {
    const i = stack.lastIndexOf(close)
    if (i >= 0) stack.splice(i, 1)
  }
}

if (isAndroid) {
  void App.addListener('backButton', ({ canGoBack }) => {
    const top = stack[stack.length - 1]
    if (top) return top()
    const path = window.location.pathname
    if (canGoBack && !/\/app\/?$/.test(path)) window.history.back()
    else void App.minimizeApp()
  })
}
