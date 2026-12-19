// Στοιχεία της δοκιμαστικής λειτουργίας (χρησιμοποιούνται και στα στιγμιότυπα).
export const DEMO_MOM = '00000000-0000-0000-0000-000000000001';
export const DEMO_DAD = '00000000-0000-0000-0000-000000000002';
export const DEMO_CASE = '00000000-0000-0000-0000-000000000099';

export const DEMO_CHILD = { name: 'Νίκος', birthDate: '2018-04-12' };
export const DEMO_ACCOUNT = { name: 'Μαρία', role: 'mother' as const, email: 'maria@example.com' };

export const isDemo = () => typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

export const demoMessages = () => [
  { id: 'm1', sender_id: DEMO_DAD, created_at: hoursAgo(26), flag_tone: false, content: 'Καλησπέρα! Την Πέμπτη έχει ενημέρωση γονέων στις 18:00. Θα μπορέσεις να έρθεις;' },
  { id: 'm2', sender_id: DEMO_MOM, created_at: hoursAgo(25), flag_tone: false, content: 'Ναι, θα είμαι εκεί. Ευχαριστώ που με θύμισες.', read_at: hoursAgo(24) },
  { id: 'm3', sender_id: DEMO_DAD, created_at: hoursAgo(3), flag_tone: false, content: 'Πήρα τα φάρμακα από το φαρμακείο. Θα τα έχει στην τσάντα.' },
  { id: 'm4', sender_id: DEMO_MOM, created_at: hoursAgo(2), flag_tone: false, content: 'Τέλεια, σε ευχαριστώ 🙂' },
];
