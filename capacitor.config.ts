import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.gharbolo.app',
  appName: 'GharBolo',
  webDir: 'dist',
  loggingBehavior: 'none',
  android: { webContentsDebuggingEnabled: false, backgroundColor: '#111311', adjustMarginsForEdgeToEdge: 'force' }
};

export default config;
