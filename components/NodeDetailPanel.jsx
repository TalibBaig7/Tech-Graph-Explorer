'use client';

import { useEffect, useState } from 'react';
import StateBanner from './StateBanner';

const TYPE_COLOR = {
  Technology: 'var(--node-technology)',
  Skill: 'var(--node-skill)',
  Role: 'var(--node-role)',
  Concept: 'var(--node-concept)',
};

const TYPE_BG = {
  Technology: 'rgba(14, 124, 123, 0.12)',
  Skill: 'rgba(199, 125, 43, 0.12)',
  Role: 'rgba(123, 95, 201, 0.12)',
  Concept: 'rgba(61, 111, 176, 0.12)',
};

/**
 * Detail + "what to learn next" side panel for the currently centered node.
 * Suggestions only apply to Technology nodes (the recommendation query is
 * scoped to the Technology–RELATED_TO subgraph) — other node types still get
 * their description, just without the suggestions section.
 */
export default function NodeDetailPanel({ node, isCenter = false, onFocus }) {
  const [suggestions, setSuggestions] = useState(null);
  const [skills, setSkills] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | error

  useEffect(() => {
    if (!node || node.type !== 'Technology') {
      setSuggestions(null);
      setSkills(null);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    fetch(`/api/suggestions/${encodeURIComponent(node.name)}`)
      .then((res) => {
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setSuggestions(data.suggestions);
        setSkills(data.skills);
        setStatus('idle');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [node]);

  if (!node) {
    return (
      <div className="flex h-full items-start rounded-xl border border-border bg-surface p-5 text-sm text-muted">
        Click any node in the graph to see its details here.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-border bg-surface p-5">
      <div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
          style={{ backgroundColor: TYPE_BG[node.type] ?? '#eee', color: TYPE_COLOR[node.type] ?? '#555' }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: TYPE_COLOR[node.type] ?? '#999' }}
            aria-hidden="true"
          />
          {node.type}
        </span>
        <h3 className="mt-2 text-lg font-semibold text-ink">{node.name}</h3>
        {node.category && <p className="text-xs text-muted">{node.category}</p>}
        {node.description && <p className="mt-2 text-sm leading-relaxed text-ink">{node.description}</p>}
        {!isCenter && onFocus && (
          <button
            type="button"
            onClick={() => onFocus(node)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border bg-paper px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            </svg>
            Recenter graph on {node.name}
          </button>
        )}
      </div>

      {node.type === 'Technology' && (
        <div className="border-t border-border pt-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">What to learn next</h4>
          {status === 'loading' && <div className="mt-2"><StateBanner variant="loading" title="Finding suggestions…" /></div>}
          {status === 'error' && (
            <div className="mt-2">
              <StateBanner variant="error" title="Couldn't load suggestions" description="The graph database may be unreachable." />
            </div>
          )}
          {status === 'idle' && suggestions && suggestions.length === 0 && (
            <p className="mt-2 text-sm text-muted">No further suggestions beyond {node.name}&rsquo;s immediate neighbors.</p>
          )}
          {status === 'idle' && suggestions && suggestions.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <li key={s.name} className="rounded-full border border-border bg-paper px-2.5 py-1 text-xs font-medium text-ink">
                  {s.name}
                </li>
              ))}
            </ul>
          )}

          {status === 'idle' && skills && skills.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Skills in this neighborhood</h4>
              <ul className="mt-2 space-y-1">
                {skills.slice(0, 6).map((s) => (
                  <li key={s.name} className="text-sm text-ink">
                    {s.name}
                    <span className="text-muted"> — needed by {s.neededBy.slice(0, 3).join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
