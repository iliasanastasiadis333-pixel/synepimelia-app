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

  android: {
    // Από το Android 15 η εφαρμογή ζωγραφίζεται κάτω από τη μπάρα του κινητού και τα κουμπιά πλοήγησης.
    // Με αυτό, η σελίδα μένει ανάμεσά τους και δεν κόβεται ούτε πάνω ούτε κάτω.
    adjustMarginsForEdgeToEdge: 'auto',
  },

  // Plugins configuration
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;
