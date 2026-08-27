import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';
import { dbErrorResponse } from '@/lib/apiError';
import { shapeGraph } from '@/lib/shapeGraph';

export const dynamic = 'force-dynamic';

// Query 2 — multi-hop traversal. This is the Explorer's core query: given a
// node name, return every node reachable within `hops` steps (1–3) along
// with the paths connecting them, ready to hand to the force-directed graph.
const CYPHER = `
  MATCH path = (t {name: $name})-[*1..$hops]-(connected)
  RETURN path
  LIMIT 75
`;

export async function GET(request, { params }) {
  const name = decodeURIComponent(params.name);
  const { searchParams } = new URL(request.url);
  const hops = clampHops(searchParams.get('hops'));

  try {
    // Cypher can't parameterise a variable-length relationship bound, so the
    // hop count is validated and clamped to 1–3 above, then substituted as a
    // trusted integer — never as a raw string from the request.
    const cypher = CYPHER.replace('$hops', String(hops));
    const records = await runQuery(cypher, { name });

    if (records.length === 0) {
      // The node itself might still exist with zero relationships — check
      // separately so the UI can distinguish "unknown node" from "isolated node".
      const exists = await runQuery('MATCH (n {name: $name}) RETURN n LIMIT 1', { name });
      if (exists.length === 0) {
        return NextResponse.json({ nodes: [], links: [], found: false });
      }
      const n = exists[0].get('n');
      return NextResponse.json({
        nodes: [
          {
            id: n.identity.toString(),
            name: n.properties.name,
            type: n.labels[0],
            description: n.properties.description ?? null,
            category: n.properties.category ?? null,
          },
        ],
        links: [],
        found: true,
      });
    }

    const graph = shapeGraph(records);
    return NextResponse.json({ ...graph, found: true });
  } catch (err) {
    return dbErrorResponse(err);
  }
}

function clampHops(raw) {
  const n = Number.parseInt(raw ?? '2', 10);
  if (Number.isNaN(n)) return 2;
  return Math.min(3, Math.max(1, n));
}
