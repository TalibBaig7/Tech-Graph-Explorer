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
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <span className="text-xs font-semibold uppercase tracking-wider text-accent">CognoDB · Graph Explorer</span>
      <h1 className="mt-3 text-3xl font-semibold text-ink sm:text-4xl">Knowledge Graph Explorer</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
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
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-10">
        <Legend />
      </div>
    </main>
  );
}
