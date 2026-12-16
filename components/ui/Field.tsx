import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const controlClass =
  'min-h-12 w-full rounded-xl border border-edge bg-white px-4 py-3 text-base text-ink focus:border-ink focus:ring-2 focus:ring-brand-200 focus:outline-none disabled:bg-sand aria-invalid:border-danger';

type Common = { label: string; hint?: string; error?: string; hideLabel?: boolean };

function Wrapper({ id, label, hint, error, hideLabel, children }: Common & { id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-semibold'}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, hideLabel, className = '', ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} hideLabel={hideLabel}>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className={`${controlClass} ${className}`} {...props} />
    </Wrapper>
  );
}

export function SelectField({ label, hint, error, hideLabel, className = '', ...props }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} hideLabel={hideLabel}>
      <select id={id} aria-invalid={error ? true : undefined} className={`${controlClass} ${className}`} {...props} />
    </Wrapper>
  );
}

export function TextAreaField({ label, hint, error, hideLabel, className = '', ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} hideLabel={hideLabel}>
      <textarea id={id} aria-invalid={error ? true : undefined} className={`${controlClass} resize-none ${className}`} {...props} />
    </Wrapper>
  );
}
