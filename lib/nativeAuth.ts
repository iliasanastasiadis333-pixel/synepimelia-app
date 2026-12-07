import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { App } from '@capacitor/app';
import { supabase } from '@/lib/supabaseClient';

// Custom scheme registered in android/app/src/main/AndroidManifest.xml
// and allowed in Supabase → Authentication → URL Configuration → Redirect URLs.
export const NATIVE_REDIRECT_URL = 'com.synepimelia.app://login-callback';

export const isNativeApp = () => Capacitor.isNativePlatform();

// Google blocks sign-in inside embedded webviews, so on native we open the system browser.
export async function signInWithGoogleNative(): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: NATIVE_REDIRECT_URL,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    return error?.message ?? 'Αποτυχία σύνδεσης με Google';
  }

  await Browser.open({ url: data.url, windowName: '_self' });
  return null;
}

// Receives the deep link after the system browser returns to the app.
export async function listenForNativeAuthCallback() {
  return App.addListener('appUrlOpen', async ({ url }) => {
    if (!url.startsWith(NATIVE_REDIRECT_URL)) return;

    await Browser.close();

    const parsed = new URL(url);
    const code = parsed.searchParams.get('code');
    if (code) {
      await supabase.auth.exchangeCodeForSession(code);
    } else {
      const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      const accessToken = hash.get('access_token');
      const refreshToken = hash.get('refresh_token');
      if (accessToken && refreshToken) {
        await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      }
    }

    window.location.href = '/dashboard';
  });
}
