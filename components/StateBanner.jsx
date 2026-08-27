'use client';

const VARIANTS = {
  loading: {
    className: 'border-border bg-surface',
    icon: (
      <svg className="h-5 w-5 animate-spin text-accent" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
      </svg>
    ),
  },
  empty: {
    className: 'border-border bg-surface',
    icon: (
      <svg className="h-5 w-5 text-muted" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  error: {
    className: 'border-danger/40 bg-danger-bg',
    icon: (
      <svg className="h-5 w-5 text-danger" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
};

/**
 * A single component for the three required non-happy-path states so every
 * screen renders them identically instead of ad-hoc spinners/blank divs.
 */
export default function StateBanner({ variant = 'loading', title, description, action }) {
  const v = VARIANTS[variant] ?? VARIANTS.loading;
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 ${v.className}`} role={variant === 'error' ? 'alert' : 'status'}>
      <span className="mt-0.5 flex-shrink-0">{v.icon}</span>
      <div className="flex-1">
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
