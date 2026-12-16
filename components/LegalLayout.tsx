import Link from 'next/link';
import { Logo } from './Logo';

const LINKS = [
  ['/terms', 'Όροι Χρήσης'],
  ['/privacy', 'Απόρρητο'],
];

// Κοινό περίβλημα για τα νομικά κείμενα: κεφαλίδα, τίτλος, περιεχόμενα και τυπογραφία.
export function LegalLayout({
  current,
  title,
  updated,
  contents,
  children,
}: {
  current?: string;
  title: string;
  updated?: string;
  contents?: string[];
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-line bg-paper">
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex gap-4 text-sm">
            {LINKS.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={current === href ? 'page' : undefined}
                className={current === href ? 'font-bold underline underline-offset-4' : 'text-muted hover:text-ink'}
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <h1 className="text-[28px] leading-9 font-bold text-balance sm:text-[40px] sm:leading-[1.15]">{title}</h1>
        {updated && <p className="mt-2 text-sm text-muted">Ημερομηνία τελευταίας ενημέρωσης: {updated}</p>}

        {contents && (
          <details className="mt-8 rounded-2xl border border-line bg-white px-4 py-3">
            <summary className="cursor-pointer font-semibold">Περιεχόμενα</summary>
            <ul className="mt-3 space-y-2">
              {contents.map((heading, i) => (
                <li key={heading}>
                  <a href={`#s${i + 1}`} className="text-muted underline-offset-4 hover:text-ink hover:underline">
                    {heading}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="legal mt-10">{children}</div>

        <p className="mt-12 border-t border-line pt-6">
          <Link href="/" className="text-sm font-semibold underline underline-offset-4">
            Πίσω στην αρχική
          </Link>
        </p>
      </div>
    </main>
  );
}
