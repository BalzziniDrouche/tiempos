import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.balzzini.tiempos',
  appName: 'Tiempos',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  }
};

export default config;
