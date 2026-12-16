'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_TYPES } from '@/lib/media';

const MAX_SECONDS = 180;

// Ηχογράφηση φωνητικού μηνύματος (έως 3 λεπτά).
export function useVoiceRecorder(onDone: (audio: Blob, seconds: number) => void, onError: (message: string) => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const elapsed = useRef(0);
  const discard = useRef(false);

  const stop = useCallback((cancel = false) => {
    discard.current = cancel;
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  // Αν κλείσει η οθόνη, η ηχογράφηση σταματά και το μικρόφωνο απελευθερώνεται.
  useEffect(() => () => stop(true), [stop]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Η συσκευή δεν υποστηρίζει ηχογράφηση.');
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError('Δεν δόθηκε πρόσβαση στο μικρόφωνο. Επιτρέψτε το από τις ρυθμίσεις, ή ενημερώστε την εφαρμογή από το Google Play.');
      return;
    }

    const mimeType = AUDIO_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const chunks: Blob[] = [];
    const next = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 });
    next.ondataavailable = (e) => chunks.push(e.data);
    next.onstop = () => {
      clearInterval(timer.current);
      stream.getTracks().forEach((track) => track.stop());
      setRecording(false);
      if (!discard.current) onDone(new Blob(chunks, { type: next.mimeType }), elapsed.current);
    };

    recorder.current = next;
    discard.current = false;
    elapsed.current = 0;
    setSeconds(0);
    next.start();
    setRecording(true);
    timer.current = setInterval(() => {
      elapsed.current += 1;
      setSeconds(elapsed.current);
      if (elapsed.current >= MAX_SECONDS) stop();
    }, 1000);
  };

  return { recording, seconds, start, stop };
}
