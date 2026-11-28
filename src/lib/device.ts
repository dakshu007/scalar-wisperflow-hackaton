import { Capacitor, registerPlugin } from '@capacitor/core'

export type Provider = 'chat' | 'voice'
export type ProviderStatus = Record<Provider, boolean>
export const onAndroid = Capacitor.getPlatform() === 'android'
interface DevicePlugin {
  status(): Promise<ProviderStatus>
  configure(options: { provider: Provider }): Promise<{ saved: boolean }>
  test(options: { provider: Provider }): Promise<void>
  remove(options: { provider: Provider }): Promise<void>
  request<T>(options: { provider: Provider; messages?: unknown; mode?: string }): Promise<T>
  feedback(options: { kind: 'select' | 'confirm' | 'voice' }): Promise<void>
}
export const device = registerPlugin<DevicePlugin>('HouseProviders')
export let savedProviders: ProviderStatus = { chat: false, voice: false }

export async function refreshProviders() {
  if (onAndroid) savedProviders = await device.status()
  return savedProviders
}

export const initialProviders = refreshProviders().catch(() => savedProviders)

export function haptic(kind: 'select' | 'confirm' | 'voice' = 'select') {
  if (onAndroid && localStorage.getItem('gharbolo:haptics') !== 'off') {
    void device.feedback({ kind }).catch(() => {})
  }
}
