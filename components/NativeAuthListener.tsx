'use client';

import { useEffect } from 'react';
import { isNativeApp, listenForNativeAuthCallback } from '@/lib/nativeAuth';
import { supabase } from '@/lib/supabaseClient';

// Mounted once in the root layout so the app can finish Google sign-in
// when the system browser hands control back to the app.
export function NativeAuthListener() {
  useEffect(() => {
    if (!isNativeApp()) return;

    // Στην εφαρμογή δεν θέλουμε τη σελίδα προώθησης: ανοίγει κατευθείαν
    // η συνομιλία (αν έχει γίνει σύνδεση) ή η σύνδεση.
    if (window.location.pathname === '/') {
      supabase.auth.getSession().then(({ data }) => {
        window.location.replace(data.session ? '/dashboard' : '/login');
      });
    }

    const listenerPromise = listenForNativeAuthCallback();
    return () => {
      listenerPromise.then((listener) => listener.remove());
    };
  }, []);

  return null;
}
