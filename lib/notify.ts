import { createSign } from 'node:crypto';
import { after } from 'next/server';
import { admin } from '@/lib/serverCase';

// Ειδοποιήσεις στο κινητό μέσω Firebase Cloud Messaging. Χωρίς το
// FIREBASE_SERVICE_ACCOUNT (το JSON του λογαριασμού υπηρεσίας) δεν στέλνεται τίποτα.
// Οι ειδοποιήσεις μηνυμάτων δείχνουν όνομα και κείμενο, όπως στις άλλες εφαρμογές συνομιλίας (ο χρήστης το ζήτησε).
// Αν δεν θέλει να φαίνονται στην κλειδωμένη οθόνη, το ρυθμίζει το ίδιο το κινητό (Ειδοποιήσεις → Κλειδωμένη οθόνη).

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let cached: { token: string; expires: number } | null = null;

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function accessToken(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.expires > now + 60) return cached.token;

  const unsigned = `${base64url({ alg: 'RS256', typ: 'JWT' })}.${base64url({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(account.private_key, 'base64url');

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  if (!response.ok) throw new Error(`FCM token: ${response.status}`);
  const data = await response.json();
  cached = { token: data.access_token, expires: now + data.expires_in };
  return cached.token;
}

async function send(userId: string, body: string, title: string) {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return;
  const account = JSON.parse(raw) as ServiceAccount;

  const { data, error } = await admin.from('device_tokens').select('token').eq('user_id', userId);
  if (error) throw error;
  if (!data?.length) return;

  const authorization = `Bearer ${await accessToken(account)}`;
  await Promise.all(
    data.map(async ({ token }) => {
      const response = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token, notification: { title, body }, android: { priority: 'high', notification: { channel_id: 'messages' } } } }),
      });
      // 404: η εφαρμογή απεγκαταστάθηκε, η συσκευή δεν υπάρχει πια.
      if (response.status === 404) await admin.from('device_tokens').delete().eq('token', token);
      else if (!response.ok) console.error('FCM send failed:', response.status, await response.text());
    })
  );
}

// Στέλνεται αφού απαντήσει ο server, ώστε να μην καθυστερεί ούτε να χαλάει την ενέργεια.
export function notify(userId: string | null | undefined, body: string, title = 'Συνεπιμέλεια') {
  if (!userId || !process.env.FIREBASE_SERVICE_ACCOUNT) return;
  after(() => send(userId, body, title).catch((err) => console.error('Notification failed:', err)));
}
