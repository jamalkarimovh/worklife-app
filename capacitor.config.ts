import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.worklife.app',
  appName: 'WorkLife',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
