import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kinflow.familycashflow',
  appName: 'KinFlow',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    backgroundColor: '#EEF4FF',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#EEF4FF',
  },
  plugins: {
    StatusBar: {
      style: 'DEFAULT',
      overlaysWebView: true,
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
