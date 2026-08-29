'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { forceCollide } from 'd3-force-3d';

// react-force-graph touches `window`/canvas at import time, so it can only
// load on the client — ssr:false keeps it out of the server bundle entirely.
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false });

const COLOR = {
  Technology: '#0e7c7b',
  Skill: '#c77d2b',
  Role: '#7b5fc9',
  Concept: '#3d6fb0',
};

const CENTER_COLOR = '#17212B';
const LABEL_COLOR = '#17212B';
const HIGHLIGHT_RING = '#0e7c7b';

/**
 * @param data           { nodes, links } to render.
 * @param centerName     name of the node to draw larger/darker as the
 *                        current focal point (used by the main explorer).
 * @param highlightNames optional array of names to ring (used by the
 *                        path-finder to mark the two endpoints).
 * @param onNodeClick    single click — select a node (doesn't navigate).
 * @param onNodeFocus    double click — recenter/navigate onto a node.
 */
export default function GraphView({
  data,
  centerName,
  highlightNames,
  onNodeClick,
  onNodeFocus,
  height = 520,
}) {
  const fgRef = useRef();
  const wrapRef = useRef();
  const lastConfiguredData = useRef(null);
  // The graph is only rendered once we know the real pixel width of its
  // container — letting react-force-graph-2d auto-detect its own width can
  // race the CSS grid/flex layout it sits in, so it can settle on a wider
  // (or narrower) canvas than what's actually visible. That mismatch is
  // what made the graph appear off-center, requiring a drag to find it.
  // Measuring the container ourselves and re-centering whenever it resizes
  // keeps the two in sync.
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const graphData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    // react-force-graph mutates node/link objects in place (adds x/y/vx/vy) —
    // clone so repeated renders of the same fetched payload don't collide.
    return {
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.links.map((l) => ({ ...l })),
    };
  }, [data]);

  // Re-center whenever the measured container width changes (e.g. the
  // sidebar/detail panel loads in, the browser resizes) — but only once the
  // graph has already settled once (lastConfiguredData is set below), so
  // this doesn't fight the initial physics settle.
  useEffect(() => {
    if (!width) return;
    const fg = fgRef.current;
    if (fg && lastConfiguredData.current === graphData) {
      fg.zoomToFit(400, 40);
    }
  }, [width, graphData]);

  if (!data || graphData.nodes.length === 0) return null;

  const highlightSet = highlightNames?.length ? new Set(highlightNames) : null;

  function radiusFor(node) {
    if (node.name === centerName) return 8;
    if (highlightSet?.has(node.name)) return 7;
    return 4;
  }

  function colorFor(node) {
    if (node.name === centerName) return CENTER_COLOR;
    return COLOR[node.type] ?? '#999';
  }

  // Force-graph has no built-in collision force, so with nothing but the
  // default charge/link forces, nodes (and the always-visible labels drawn
  // beneath them) can end up close enough to overlap — worse the longer a
  // name is. Spacing each node by an estimate of its label width fixes that;
  // it's an approximation (the real width depends on the render-time font
  // metrics, which the physics layer doesn't have access to) but errs
  // generous, which is the safe direction for a collision radius.
  function applyForces(fg) {
    if (!fg) return;
    fg.d3Force('charge')?.strength(-160).distanceMax(420);
    fg.d3Force('link')?.distance(60);
    fg.d3Force('collide', forceCollide((n) => 14 + Math.min((n.name ?? '').length, 30) * 2.2));
  }

  return (
    <div
      ref={wrapRef}
      className="graph-canvas-wrap w-full min-w-0 overflow-hidden rounded-xl border border-border bg-surface"
      // The canvas captures wheel events to zoom by default, which hijacks
      // normal page scrolling the moment the cursor is over the graph.
      // Letting a plain scroll fall through to the page (while still
      // allowing pinch-to-zoom and Ctrl/Cmd+scroll, both of which the
      // browser sends with ctrlKey:true) keeps scrolling predictable
      // without giving up the ability to zoom the graph.
      onWheelCapture={(e) => {
        if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
      }}
    >
      {width > 0 && (
      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        width={width}
        height={height}
        nodeRelSize={5}
        nodeLabel={(n) => `${n.name} · ${n.type}`}
        linkColor={() => 'rgba(85, 99, 111, 0.28)'}
        linkDirectionalArrowLength={3.5}
        linkDirectionalArrowRelPos={1}
        linkLabel={(l) => l.type}
        cooldownTicks={100}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const radius = radiusFor(node);
          const isCenter = node.name === centerName;

          if (highlightSet?.has(node.name) && !isCenter) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, radius + 2.5, 0, 2 * Math.PI, false);
            ctx.strokeStyle = HIGHLIGHT_RING;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
          ctx.fillStyle = colorFor(node);
          ctx.fill();

          // Always-visible label, sized in screen space (divided by
          // globalScale) so it stays a constant, legible size on screen at
          // any zoom level instead of ballooning or vanishing with the graph.
          const label = node.name;
          const fontSize = 11 / globalScale;
          ctx.font = `${isCenter ? '600 ' : ''}${fontSize}px "IBM Plex Sans", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';

          const paddingX = 3 / globalScale;
          const paddingY = 1 / globalScale;
          const textWidth = ctx.measureText(label).width;
          const boxY = node.y + radius + 1.5 / globalScale;
          ctx.fillStyle = 'rgba(243, 245, 246, 0.85)';
          ctx.fillRect(
            node.x - textWidth / 2 - paddingX,
            boxY - paddingY,
            textWidth + paddingX * 2,
            fontSize + paddingY * 2
          );

          ctx.fillStyle = LABEL_COLOR;
          ctx.fillText(label, node.x, boxY);
        }}
        nodePointerAreaPaint={(node, color, ctx) => {
          // Custom nodeCanvasObject above replaces the built-in circle, so
          // the click/hover hit-test area has to be painted explicitly too —
          // otherwise clicks stop registering on the node.
          const radius = radiusFor(node) + 2;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
          ctx.fill();
        }}
        onNodeClick={(node) => onNodeClick?.(node)}
        onNodeDoubleClick={(node) => onNodeFocus?.(node)}
        onEngineStop={() => {
          const fg = fgRef.current;
          if (!fg) return;
          // The first settle uses the library's default forces (too tight
          // for label-sized nodes). Retune once per dataset and reheat —
          // the *next* stop is the one worth framing with zoomToFit.
          if (lastConfiguredData.current !== graphData) {
            lastConfiguredData.current = graphData;
            applyForces(fg);
            fg.d3ReheatSimulation();
            return;
          }
          fg.zoomToFit(400, 40);
        }}
      />
      )}
    </div>
  );
}
