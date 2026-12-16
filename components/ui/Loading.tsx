// Σκελετός φόρτωσης στη θέση του περιεχομένου.
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" className="animate-pulse space-y-px overflow-hidden rounded-2xl border border-line bg-white">
      <span className="sr-only">Φόρτωση...</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-2 px-4 py-4">
          <div className="h-3.5 w-1/2 rounded bg-sand" />
          <div className="h-3 w-3/4 rounded bg-sand" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-edge px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{text}</p>}
      {children && <div className="mt-4 flex justify-center">{children}</div>}
    </div>
  );
}
