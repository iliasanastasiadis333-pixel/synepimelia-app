const TONES = {
  error: 'bg-danger-bg text-danger',
  success: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  info: 'bg-sand text-ink',
};

export function Notice({ tone = 'info', children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm font-medium ${TONES[tone]}`}>
      {children}
    </div>
  );
}
