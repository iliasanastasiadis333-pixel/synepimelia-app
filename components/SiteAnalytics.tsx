'use client';

import { Analytics } from '@vercel/analytics/next';

// Μετράει τις επισκέψεις στο site (πόσοι μπήκαν, από πού, πόση ώρα έμειναν).
// Μέσα στην εφαρμογή δεν στέλνει τίποτα: το BOOT_SCRIPT έχει ήδη βάλει data-app στο html.
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (document.documentElement.hasAttribute('data-app') ? null : event)} />;
}
