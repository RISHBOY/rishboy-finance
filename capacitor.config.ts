import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Must match android/app/build.gradle applicationId.
  appId: 'com.myfinance.app',
  appName: 'MR RISHBOY Finance',
  webDir: 'dist',
  server: { androidScheme: 'https' }
};

export default config;
