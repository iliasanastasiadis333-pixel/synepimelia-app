import { ChevronRight } from 'lucide-react';

// Η βασική επιφάνεια: λευκή, με λεπτό περίγραμμα, χωρίς σκιά.
export function Surface({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white ${className}`}>{children}</div>;
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 px-1 text-xs font-semibold text-muted">{children}</h2>;
}

// Ομάδα γραμμών με διαχωριστικά μέσα σε μία επιφάνεια.
export function List({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <ul className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white ${className}`}>{children}</ul>;
}

export function ListRow({
  title,
  text,
  leading,
  trailing,
  onClick,
}: {
  title: React.ReactNode;
  text?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onClick?: () => void;
}) {
  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {text && <span className="line-clamp-2 block text-sm break-words text-muted">{text}</span>}
      </span>
      {trailing}
      {onClick && <ChevronRight className="h-4 w-4 flex-none text-stone-400" aria-hidden="true" />}
    </>
  );
  const classes = 'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left';

  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} className={`${classes} transition-colors hover:bg-paper`}>
          {content}
        </button>
      ) : (
        <div className={classes}>{content}</div>
      )}
    </li>
  );
}
