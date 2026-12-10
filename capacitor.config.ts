/// <reference types="@capacitor/splash-screen" />
/// <reference types="@capacitor/app" />
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.balzzini.tiempos',
  appName: 'Tiempos',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    App: {
      disableBackButtonHandler: false
    },
    SplashScreen: {
      launchShowDuration: 10000,
      launchAutoHide: true,
      launchFadeOutDuration: 360,
      backgroundColor: '#13203b',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_INSIDE',
      showSpinner: false
    }
  }
};

export default config;
