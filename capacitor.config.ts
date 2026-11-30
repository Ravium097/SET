import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ravium097.base',
  appName: 'BASE.',
  webDir: 'dist-native',
  ios: {
    // The existing UI already handles env(safe-area-inset-*).
    contentInset: 'never',
    backgroundColor: '#101113',
  },
};

export default config;
