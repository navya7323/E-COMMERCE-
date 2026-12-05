import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

interface EditorialButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'solid-dark' | 'ghost-light' | 'circle-light' | 'circle-dark';
  withArrow?: boolean;
  children?: ReactNode;
}

/**
 * Tactile Editorial Luxury button variants per DESIGN.md Section 8.
 */
export function EditorialButton({
  variant = 'solid-dark',
  withArrow = false,
  children,
  className = '',
  ...rest
}: EditorialButtonProps) {
  if (variant === 'circle-light' || variant === 'circle-dark') {
    const borderClass =
      variant === 'circle-light'
        ? 'border-[var(--border-light-subtle)] text-[var(--text-espresso-primary)] hover:bg-[var(--text-espresso-primary)] hover:text-[var(--text-cream-primary)]'
        : 'border-[var(--border-dark-subtle)] text-[var(--text-cream-primary)] hover:bg-[var(--text-cream-primary)] hover:text-[var(--text-espresso-primary)]';

    return (
      <button
        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-300 ease-luxury ${borderClass} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }

  const basePill =
    'group inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 font-sans text-[11px] font-semibold tracking-[0.12em] uppercase transition-all duration-300 ease-luxury disabled:opacity-50 disabled:cursor-not-allowed';

  const variantClasses =
    variant === 'solid-dark'
      ? 'bg-[var(--accent-cocoa-cta)] text-[var(--text-cream-primary)] hover:bg-[var(--bg-espresso-elevated)]'
      : 'bg-[rgba(255,255,255,0.06)] border border-[rgba(246,239,232,0.45)] text-[var(--text-cream-primary)] hover:bg-[var(--text-cream-primary)] hover:text-[var(--text-espresso-primary)]';

  return (
    <button className={`${basePill} ${variantClasses} ${className}`} {...rest}>
      <span>{children}</span>
      {withArrow && (
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 ease-luxury group-hover:translate-x-1" />
      )}
    </button>
  );
}
