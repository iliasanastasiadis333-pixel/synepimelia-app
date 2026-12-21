import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { authHeaders } from '@/lib/authHeaders';

// Ειδοποιήσεις στην εφαρμογή. Ανοίγουν μόνο όταν έχει στηθεί το Firebase
// (NEXT_PUBLIC_PUSH_ENABLED=true): χωρίς αυτό το register() κλείνει την εφαρμογή.
const KEY = 'push_token';

// Κανάλι υψηλής σημασίας: έτσι η ειδοποίηση πέφτει από πάνω στην οθόνη (banner), όπως στο WhatsApp.
// Το ίδιο id το στέλνει και ο server (lib/notify.ts). Αν αλλάξει η σημασία, χρειάζεται ΝΕΟ id,
// γιατί το Android δεν επιτρέπει στην εφαρμογή να αλλάξει κανάλι που υπάρχει ήδη.
export const MESSAGE_CHANNEL = 'messages';

const available = () =>
  process.env.NEXT_PUBLIC_PUSH_ENABLED === 'true' && Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications');

export async function registerPush() {
  if (!available()) return;

  await PushNotifications.removeAllListeners();
  await PushNotifications.addListener('registration', async ({ value }) => {
    localStorage.setItem(KEY, value);
    await fetch('/api/push/token', { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ token: value }) });
  });

  let { receive } = await PushNotifications.checkPermissions();
  if (receive === 'prompt' || receive === 'prompt-with-rationale') ({ receive } = await PushNotifications.requestPermissions());
  if (receive === 'granted') {
    await PushNotifications.createChannel({
      id: MESSAGE_CHANNEL,
      name: 'Μηνύματα και ενημερώσεις',
      description: 'Νέα μηνύματα, αιτήματα και υπενθυμίσεις',
      importance: 5,
      visibility: 0,
      vibration: true,
    }).catch(() => {}); // μόνο στο Android 8 και πάνω· αλλού δεν χρειάζεται
    await PushNotifications.register();
  }
}

// Πριν την αποσύνδεση, για να μη φτάνουν ειδοποιήσεις σε όποιον πήρε τη συσκευή.
export async function unregisterPush() {
  const token = localStorage.getItem(KEY);
  if (!token) return;
  await fetch('/api/push/token', { method: 'DELETE', headers: await authHeaders(), body: JSON.stringify({ token }) });
  localStorage.removeItem(KEY);
}
