'use client';

import { useState } from 'react';
import SearchBar from './SearchBar';
import GraphView from './GraphView';
import StateBanner from './StateBanner';
import { orderPathSteps } from '@/lib/pathOrder';

/**
 * "Compare two nodes" — the panel content wired to query 4 (shortestPath,
 * /api/path). Deliberately independent of the main explorer's
 * centered-node/hop state so opening it never disturbs the graph above; it
 * has its own from/to/status/result state and its own small GraphView
 * instance.
 *
 * This component renders panel content only — no toggle button and no
 * outer bordered card. It's shown/hidden by the parent (ExplorerContent),
 * which owns the open/closed state as part of the merged search+compare row.
 */
export default function PathFinder({ initialFrom = '', onFocusNode }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | error | not-found
  const [result, setResult] = useState(null); // { graph, steps }
  const [errorMessage, setErrorMessage] = useState('');

  async function findPath(fromName, toName) {
    if (!fromName || !toName) return;
    setStatus('loading');
    setResult(null);
    try {
      const res = await fetch(`/api/path?from=${encodeURIComponent(fromName)}&to=${encodeURIComponent(toName)}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Request failed');
      }
      const data = await res.json();
      if (!data.found) {
        setStatus('not-found');
        return;
      }
      setResult({ graph: data, steps: orderPathSteps(data, fromName, toName) });
      setStatus('idle');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err.message);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
        <SearchBar placeholder="From…" initialQuery={initialFrom} onSelect={(r) => setFrom(r.name)} />
        <div className="hidden items-center justify-center text-muted sm:flex">&rarr;</div>
        <SearchBar placeholder="To…" onSelect={(r) => setTo(r.name)} />
        <button
          type="button"
          disabled={!from || !to || status === 'loading'}
          onClick={() => findPath(from, to)}
          className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
        >
          Find path
        </button>
      </div>

      {(from || to) && (
        <p className="-mt-1 text-xs text-muted">
          {from || '…'} <span className="mx-1">&rarr;</span> {to || '…'}
        </p>
      )}

      {status === 'loading' && <StateBanner variant="loading" title="Finding the shortest path…" />}

      {status === 'error' && (
        <StateBanner
          variant="error"
          title="Can't reach the graph database right now"
          description={errorMessage || 'Please try again in a moment.'}
        />
      )}

      {status === 'not-found' && (
        <StateBanner
          variant="empty"
          title="No path found"
          description={`There's no connected route between "${from}" and "${to}" in the graph.`}
        />
      )}

      {status === 'idle' && result && (
        <div className="flex min-w-0 flex-col gap-3">
          <GraphView
            data={result.graph}
            highlightNames={[from, to]}
            onNodeClick={() => {}}
            onNodeFocus={(n) => onFocusNode?.(n.name)}
            height={300}
          />
          {result.steps && (
            <ol className="flex flex-wrap items-center gap-1.5 text-sm">
              {result.steps.map((step, i) => (
                <li key={step.node.id} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-xs text-muted">&ndash;[{step.relType}]&ndash;</span>}
                  <button
                    type="button"
                    onClick={() => onFocusNode?.(step.node.name)}
                    className="rounded-full border border-border bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                  >
                    {step.node.name}
                  </button>
                </li>
              ))}
            </ol>
          )}
          <p className="text-xs text-muted">
            {result.steps ? `${result.steps.length - 1} hop${result.steps.length - 1 === 1 ? '' : 's'} apart. ` : ''}
            Click a node above (or double-click a node in the graph) to open it in the explorer.
          </p>
        </div>
      )}
    </div>
  );
}
