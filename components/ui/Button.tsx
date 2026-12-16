import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerSolid' | 'text';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-brand-700 disabled:bg-stone-300 disabled:text-stone-600',
  secondary: 'border border-edge bg-white text-ink hover:bg-paper disabled:text-stone-400',
  danger: 'border border-danger/30 bg-white text-danger hover:bg-danger-bg disabled:opacity-50',
  dangerSolid: 'bg-danger text-white hover:opacity-90 disabled:bg-stone-300 disabled:text-stone-600',
  text: 'text-ink underline underline-offset-4 hover:bg-sand disabled:opacity-50',
};

// Για συνδέσμους που πρέπει να μοιάζουν με κουμπί.
export const buttonClass = (variant: ButtonVariant = 'primary', size: 'md' | 'sm' = 'md') =>
  `inline-flex items-center justify-center gap-2 rounded-xl text-center font-semibold transition-colors duration-150 disabled:cursor-not-allowed ${
    size === 'md' ? 'min-h-12 px-4 text-base' : 'min-h-10 px-3 text-sm'
  } ${VARIANTS[variant]}`;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  block?: boolean;
};

export function Button({ variant = 'primary', size = 'md', block = false, className = '', type = 'button', ...props }: Props) {
  return <button type={type} className={`${buttonClass(variant, size)} ${block ? 'w-full' : ''} ${className}`} {...props} />;
}
