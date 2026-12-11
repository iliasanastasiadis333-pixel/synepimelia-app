import Link from 'next/link';

// Λογότυπο: εικονίδιο της εφαρμογής (public/logo-icon.png) και το όνομα δίπλα.
export function Logo({ light = false, href = '/' }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 sm:gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-icon.png"
        alt=""
        aria-hidden="true"
        width={512}
        height={512}
        className="h-7 w-7 rounded-lg object-cover sm:h-9 sm:w-9"
      />
      <span className={`font-display text-base font-semibold sm:text-xl ${light ? 'text-paper' : 'text-ink'}`}>
        Συνεπιμέλεια
      </span>
    </Link>
  );
}
