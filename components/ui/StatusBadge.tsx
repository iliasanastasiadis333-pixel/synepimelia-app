import { Check, Clock, Minus, X } from 'lucide-react';

export type Status = 'pending' | 'approved' | 'rejected' | 'neutral';

const STYLES = {
  pending: { Icon: Clock, className: 'bg-warn-bg text-warn' },
  approved: { Icon: Check, className: 'bg-ok-bg text-ok' },
  rejected: { Icon: X, className: 'bg-danger-bg text-danger' },
  neutral: { Icon: Minus, className: 'bg-sand text-muted' },
};

export function StatusBadge({ status, children }: { status: Status; children: React.ReactNode }) {
  const { Icon, className } = STYLES[status];
  return (
    <span className={`inline-flex flex-none items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {children}
    </span>
  );
}
