import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.unisay',
  appName: 'Unisay',
  webDir: 'dist',
  loggingBehavior: 'none',
  android: {
    webContentsDebuggingEnabled: false,
    backgroundColor: '#F4F3EF',
    adjustMarginsForEdgeToEdge: 'force',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_unisay',
      iconColor: '#1E7A5C',
    },
  },
}

export default config
