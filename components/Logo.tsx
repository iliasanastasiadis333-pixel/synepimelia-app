import Link from 'next/link';

// Σήμα: δύο κύκλοι που τέμνονται. Το κοινό τους μέρος είναι το παιδί.
export function Logo({ light = false, href = '/' }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 sm:gap-2.5">
      <svg viewBox="0 0 34 22" className="h-5 w-[1.95rem] sm:h-[1.35rem] sm:w-[2.1rem]" aria-hidden="true">
        <circle cx="11" cy="11" r="10" className={light ? 'fill-brand-200' : 'fill-brand-700'} />
        <circle cx="23" cy="11" r="10" className="fill-coral-500" />
        <path d="M17 3a10 10 0 0 1 0 16 10 10 0 0 1 0-16z" className={light ? 'fill-paper' : 'fill-ink'} />
      </svg>
      <span className={`font-display text-base font-semibold sm:text-xl ${light ? 'text-paper' : 'text-ink'}`}>
        Συνεπιμέλεια
      </span>
    </Link>
  );
}
