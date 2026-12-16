export const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.synepimelia.app';

export function PlayButton({ light = false }: { light?: boolean }) {
  return (
    <a
      href={PLAY_URL}
      className={`inline-flex items-center gap-3 rounded-2xl px-6 py-3.5 transition hover:-translate-y-0.5 ${
        light ? 'bg-white text-brand-900' : 'bg-brand-800 text-white hover:bg-brand-700'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true" fill="currentColor">
        <path d="M4 3.3c0-.9 1-1.500 1.800-1L20.100 11c.8.4.8 1.600 0 2L5.800 21.700c-.8.500-1.800-.1-1.800-1V3.300Z" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-xs font-medium opacity-80">Λήψη από το</span>
        <span className="block text-lg font-bold">Google Play</span>
      </span>
    </a>
  );
}
