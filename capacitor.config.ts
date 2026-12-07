import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.synepimelia.app',
  appName: 'Synepimelia',
  // Placeholder folder required by the Capacitor CLI. The app loads the live site below.
  webDir: 'www',

  server: {
    url: 'https://synepimelia-app.vercel.app',
    androidScheme: 'https',
  },

  // Plugins configuration
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;
