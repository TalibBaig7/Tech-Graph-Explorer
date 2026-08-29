'use client';

import { useRouter } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import Legend from '@/components/Legend';

const EXAMPLES = ['React', 'PostgreSQL', 'Docker', 'Full Stack Developer'];

export default function HomePage() {
  const router = useRouter();

  function goTo(name) {
    router.push(`/explorer?node=${encodeURIComponent(name)}`);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      {/* A faint dot grid, echoing the graph itself, keeps the page from
          feeling empty without competing with the card in front of it. */}
      <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-surface px-8 py-12 text-center shadow-lg shadow-ink/5 sm:px-14 sm:py-16">
        <GraphMark />

        <span className="mt-6 inline-block text-xs font-semibold uppercase tracking-wider text-accent">
          CognoDB · Graph Explorer
        </span>
        <h1 className="mt-3 text-3xl font-semibold text-ink sm:text-4xl">Knowledge Graph Explorer</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
          Search a technology, skill, role, or concept and see how it connects to everything
          else — what it relates to, what it requires, and what to learn next.
        </p>

        <div className="mt-8 w-full">
          <SearchBar autoFocus onSelect={(r) => goTo(r.name)} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-muted">Try:</span>
          {EXAMPLES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => goTo(name)}
              className="rounded-full border border-border bg-paper px-3 py-1 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
            >
              {name}
            </button>
          ))}
        </div>

        <div className="mt-10 flex justify-center border-t border-border pt-6">
          <Legend />
        </div>
      </div>
    </main>
  );
}

/** Small decorative cluster of connected nodes, in the same four colors the
 * real graph uses — a light visual cue for what this app does, sized to sit
 * quietly above the title rather than compete with it. */
function GraphMark() {
  return (
    <svg width="88" height="44" viewBox="0 0 88 44" fill="none" className="mx-auto" aria-hidden="true">
      <g stroke="var(--node-technology)" strokeOpacity="0.35" strokeWidth="1.5">
        <line x1="44" y1="22" x2="16" y2="9" />
        <line x1="44" y1="22" x2="16" y2="35" />
        <line x1="44" y1="22" x2="72" y2="9" />
        <line x1="44" y1="22" x2="72" y2="35" />
      </g>
      <circle cx="44" cy="22" r="6" fill="var(--node-technology)" />
      <circle cx="16" cy="9" r="4" fill="var(--node-skill)" />
      <circle cx="16" cy="35" r="4" fill="var(--node-role)" />
      <circle cx="72" cy="9" r="4" fill="var(--node-concept)" />
      <circle cx="72" cy="35" r="4" fill="var(--node-technology)" />
    </svg>
  );
}
