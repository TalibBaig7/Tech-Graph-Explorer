'use client';

import dynamic from 'next/dynamic';
import { useMemo, useRef } from 'react';

// react-force-graph touches `window`/canvas at import time, so it can only
// load on the client — ssr:false keeps it out of the server bundle entirely.
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

const COLOR = {
  Technology: '#0e7c7b',
  Skill: '#c77d2b',
  Role: '#7b5fc9',
  Concept: '#3d6fb0',
};

export default function GraphView({ data, centerName, onNodeClick, height = 520 }) {
  const fgRef = useRef();

  const graphData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    // react-force-graph mutates node/link objects in place (adds x/y/vx/vy) —
    // clone so repeated renders of the same fetched payload don't collide.
    return {
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.links.map((l) => ({ ...l })),
    };
  }, [data]);

  if (!data || graphData.nodes.length === 0) return null;

  return (
    <div className="graph-canvas-wrap w-full overflow-hidden rounded-xl border border-border bg-surface">
      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        height={height}
        nodeRelSize={5}
        nodeLabel={(n) => `${n.name} · ${n.type}`}
        nodeColor={(n) => (n.name === centerName ? '#17212B' : COLOR[n.type] ?? '#999')}
        nodeVal={(n) => (n.name === centerName ? 8 : 4)}
        linkColor={() => 'rgba(85, 99, 111, 0.28)'}
        linkDirectionalArrowLength={3.5}
        linkDirectionalArrowRelPos={1}
        linkLabel={(l) => l.type}
        cooldownTicks={100}
        onNodeClick={(node) => onNodeClick?.(node)}
        onEngineStop={() => fgRef.current?.zoomToFit(400, 40)}
      />
    </div>
  );
}
