import { NextResponse } from 'next/server';
import { runQuery } from '@/lib/neo4j';
import { dbErrorResponse } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

// Query 5 — search / autocomplete across every label.
const CYPHER = `
  MATCH (n)
  WHERE toLower(n.name) CONTAINS toLower($query)
  RETURN n.name AS name, labels(n)[0] AS type
  ORDER BY n.name
  LIMIT 10
`;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const records = await runQuery(CYPHER, { query });
    const results = records.map((r) => ({ name: r.get('name'), type: r.get('type') }));
    return NextResponse.json({ results });
  } catch (err) {
    return dbErrorResponse(err);
  }
}
