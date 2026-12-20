import { Capacitor, registerPlugin } from '@capacitor/core';

const Boot = registerPlugin<{ done(): Promise<void> }>('Boot');

// Από την έκδοση 1.4 η εφαρμογή βάφει και τις μπάρες του κινητού όσο ανοίγει.
// Εδώ της λέμε ότι τελειώσαμε, για να γυρίσουν στο κανονικό χρώμα.
export const bootDone = () => {
  if (Capacitor.isPluginAvailable('Boot')) Boot.done().catch(() => {});
};
