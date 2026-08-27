import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';
import { dbErrorResponse } from '@/lib/apiError';
import { shapeGraph } from '@/lib/shapeGraph';

export const dynamic = 'force-dynamic';

// Query 4 — shortest path between two named nodes, walking any relationship
// type (not just RELATED_TO) so it still finds a route across labels, e.g.
// a Technology to a Role via REQUIRES then USED_IN.
const CYPHER = `
  MATCH (a {name: $from}), (b {name: $to}),
    path = shortestPath((a)-[*..8]-(b))
  RETURN path
`;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const from = (searchParams.get('from') || '').trim();
  const to = (searchParams.get('to') || '').trim();

  if (!from || !to) {
    return NextResponse.json({ error: 'Both "from" and "to" query parameters are required.' }, { status: 400 });
  }

  try {
    const records = await runQuery(CYPHER, { from, to });
    if (records.length === 0) {
      return NextResponse.json({ nodes: [], links: [], found: false });
    }
    return NextResponse.json({ ...shapeGraph(records), found: true });
  } catch (err) {
    return dbErrorResponse(err);
  }
}
