'use client';

import { useEffect } from 'react';
import { isNativeApp, listenForNativeAuthCallback } from '@/lib/nativeAuth';

// Mounted once in the root layout so the app can finish Google sign-in
// when the system browser hands control back to the app.
export function NativeAuthListener() {
  useEffect(() => {
    if (!isNativeApp()) return;

    const listenerPromise = listenForNativeAuthCallback();
    return () => {
      listenerPromise.then((listener) => listener.remove());
    };
  }, []);

  return null;
}
