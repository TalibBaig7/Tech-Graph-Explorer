'use client';

import { useEffect, useRef, useState } from 'react';

const TYPE_COLOR = {
  Technology: 'var(--node-technology)',
  Skill: 'var(--node-skill)',
  Role: 'var(--node-role)',
  Concept: 'var(--node-concept)',
};

/**
 * Debounced search box backed by /api/search. Calling code decides what
 * happens on selection (the landing page routes to /explorer, the explorer
 * page re-centers the graph).
 */
export default function SearchBar({ placeholder = 'Search technologies, skills, roles, concepts…', autoFocus = false, onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | error
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (!res.ok) throw new Error('search failed');
        const data = await res.json();
        setResults(data.results ?? []);
        setStatus('idle');
        setOpen(true);
      } catch {
        setStatus('error');
      }
    }, 250);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  function select(result) {
    setQuery('');
    setResults([]);
    setOpen(false);
    onSelect?.(result);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 shadow-sm focus-within:border-accent">
        <svg className="h-4 w-4 flex-shrink-0 text-muted" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          aria-label="Search the graph"
          className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
        />
        {status === 'loading' && (
          <svg className="h-4 w-4 flex-shrink-0 animate-spin text-accent" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
          </svg>
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          {results.map((r) => (
            <li key={`${r.type}-${r.name}`}>
              <button
                type="button"
                onClick={() => select(r)}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm hover:bg-accent-tint"
              >
                <span
                  className="h-2 w-2 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: TYPE_COLOR[r.type] ?? '#999' }}
                  aria-hidden="true"
                />
                <span className="font-medium text-ink">{r.name}</span>
                <span className="ml-auto text-xs text-muted">{r.type}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && status === 'idle' && results.length === 0 && query.trim().length >= 2 && (
        <div className="absolute z-10 mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted shadow-lg">
          No matches for &ldquo;{query.trim()}&rdquo;.
        </div>
      )}
    </div>
  );
}
