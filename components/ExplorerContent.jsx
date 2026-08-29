'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SearchBar from './SearchBar';
import GraphView from './GraphView';
import NodeDetailPanel from './NodeDetailPanel';
import StateBanner from './StateBanner';
import Legend from './Legend';
import PathFinder from './PathFinder';

export default function ExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const centerName = searchParams.get('node') || '';
  const hops = Number(searchParams.get('hops') || 2);

  const [graph, setGraph] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [compareOpen, setCompareOpen] = useState(false);

  const fetchGraph = useCallback(async (name, hopCount) => {
    setStatus('loading');
    setSelectedNode(null);
    try {
      const res = await fetch(`/api/node/${encodeURIComponent(name)}?hops=${hopCount}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Request failed');
      }
      const data = await res.json();
      if (!data.found) {
        setGraph(null);
        setStatus('not-found');
        return;
      }
      setGraph(data);
      setSelectedNode(data.nodes.find((n) => n.name === name) ?? null);
      setStatus('idle');
    } catch (err) {
      setGraph(null);
      setStatus('error');
      setErrorMessage(err.message);
    }
  }, []);

  useEffect(() => {
    if (centerName) fetchGraph(centerName, hops);
  }, [centerName, hops, fetchGraph]);

  function navigateTo(name, hopCount = hops) {
    router.push(`/explorer?node=${encodeURIComponent(name)}&hops=${hopCount}`);
  }

  function setHops(next) {
    if (centerName) navigateTo(centerName, next);
  }

  const nodeCount = graph?.nodes.length ?? 0;
  const linkCount = graph?.links.length ?? 0;
  const hopOptions = useMemo(() => [1, 2, 3], []);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-5 overflow-x-hidden px-5 py-6 sm:px-8">
      <div className="flex min-w-0 flex-col gap-3">
        <Link href="/" className="w-fit text-sm font-medium text-muted hover:text-accent">
          &larr; Explorer
        </Link>

        <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <SearchBar placeholder="Jump to another node…" onSelect={(r) => navigateTo(r.name)} />
            </div>
            <button
              type="button"
              onClick={() => setCompareOpen((v) => !v)}
              aria-expanded={compareOpen}
              className={`flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-2.5 text-sm font-medium transition ${
                compareOpen ? 'border-accent text-accent' : 'border-border text-muted hover:text-ink'
              }`}
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="5" cy="12" r="2.5" stroke="currentColor" strokeWidth="2" />
                <circle cx="19" cy="12" r="2.5" stroke="currentColor" strokeWidth="2" />
                <path d="M7.5 12h9" stroke="currentColor" strokeWidth="2" strokeDasharray="2 2" />
              </svg>
              <span className="hidden sm:inline">Compare</span>
              <svg
                className={`h-3 w-3 transition-transform ${compareOpen ? 'rotate-180' : ''}`}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {compareOpen && (
            <div className="mt-3.5 border-t border-border pt-3.5">
              <PathFinder initialFrom={centerName} onFocusNode={(name) => navigateTo(name)} />
            </div>
          )}
        </div>
      </div>

      {!centerName && (
        <StateBanner variant="empty" title="Nothing selected yet" description="Search for a technology, skill, role, or concept above to start exploring." />
      )}

      {centerName && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-ink">{centerName}</h1>
              {status === 'idle' && graph && (
                <p className="text-xs text-muted">
                  {nodeCount} node{nodeCount === 1 ? '' : 's'} · {linkCount} relationship{linkCount === 1 ? '' : 's'} within {hops} hop{hops === 1 ? '' : 's'}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
              {hopOptions.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHops(h)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${h === hops ? 'bg-accent text-white' : 'text-muted hover:text-ink'}`}
                >
                  {h} hop{h === 1 ? '' : 's'}
                </button>
              ))}
            </div>
          </div>

          {status === 'loading' && <StateBanner variant="loading" title="Loading the graph…" description={`Traversing ${hops} hop${hops === 1 ? '' : 's'} from ${centerName}.`} />}

          {status === 'error' && (
            <StateBanner
              variant="error"
              title="Can't reach the graph database right now"
              description={errorMessage || 'Please try again in a moment.'}
              action={
                <button type="button" onClick={() => fetchGraph(centerName, hops)} className="rounded-md border border-danger/40 bg-white px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-bg">
                  Retry
                </button>
              }
            />
          )}

          {status === 'not-found' && (
            <StateBanner variant="empty" title={`No node named "${centerName}"`} description="Try a different search — names are case-insensitive but must match exactly." />
          )}

          {status === 'idle' && graph && (
            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex min-w-0 flex-col gap-3">
                <GraphView
                  data={graph}
                  centerName={centerName}
                  onNodeClick={(n) => setSelectedNode(n)}
                  onNodeFocus={(n) => navigateTo(n.name)}
                />
                <p className="text-xs text-muted">
                  Tip: double-click a node to recenter the graph on it. Scroll to browse the page — pinch or Ctrl/Cmd+scroll to zoom the graph itself.
                </p>
                <Legend />
              </div>
              <NodeDetailPanel
                node={selectedNode}
                isCenter={selectedNode?.name === centerName}
                onFocus={(n) => navigateTo(n.name)}
              />
            </div>
          )}
        </>
      )}
    </main>
  );
}
